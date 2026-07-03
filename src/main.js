import { armKillSwitch, disarmKillSwitch } from './utils/timeoutManager.js';
import { Actor } from 'apify';
import { CheerioCrawler, log } from 'crawlee';

await Actor.init();

try {
    const input = await Actor.getInput();
    if (!input || !input.directoryUrls || input.directoryUrls.length === 0) {
        throw new Error('directoryUrls input is required!');
    }

    const { directoryUrls, maxLeads = 1000 } = input;

    let totalLeadsExtracted = 0;

    const crawler = new CheerioCrawler({
        maxConcurrency: 5,
        maxRequestRetries: 3,
        
        async requestHandler({ request, $, log }) {
            const url = request.url;
            log.info(`Scraping Real Estate Agent Directory: ${url}`);
            
            // Wait/check if it's blocked by PerimeterX / Captcha
            if ($('title').text().toLowerCase().includes('human') || $('title').text().toLowerCase().includes('captcha')) {
                throw new Error('Blocked by security check. Retrying with new fingerprint...');
            }

            // Next.js data parsing (Realtor.com often puts core data in __NEXT_DATA__)
            const nextDataScript = $('#__NEXT_DATA__').html();
            let agentsArray = [];

            if (nextDataScript) {
                try {
                    const nextData = JSON.parse(nextDataScript);
                    // This path varies depending on the current Realtor.com frontend build, but generally it's in props
                    const agentResults = nextData?.props?.pageProps?.pageData?.agents || 
                                         nextData?.props?.pageProps?.initialState?.agentSearch?.results || [];
                    
                    if (agentResults && agentResults.length > 0) {
                        agentsArray = agentResults;
                    }
                } catch (e) {
                    log.warning('Could not parse __NEXT_DATA__. Falling back to DOM parsing.');
                }
            }

            let leadsOnPage = 0;

            if (agentsArray.length > 0) {
                // Parse from JSON payload
                for (const agent of agentsArray) {
                    if (totalLeadsExtracted >= maxLeads) break;

                    const output = {
                        agentName: agent.fullName || agent.name || null,
                        agency: agent.brokerage?.name || agent.broker?.name || null,
                        phone: agent.phones?.[0]?.number || agent.phone || null,
                        experience: agent.experience ? `${agent.experience.years} years` : null,
                        rating: agent.recommendations?.rating || agent.rating || null,
                        reviewCount: agent.recommendations?.count || agent.reviewCount || null,
                        profileUrl: agent.href ? `https://www.realtor.com${agent.href}` : null,
                        scrapedAt: new Date().toISOString()
                    };

                    if (output.agentName) {
                        await pushLead(output);
                        leadsOnPage++;
                    }
                }
            } else {
                // Fallback to DOM extraction
                const agentCards = $('.agent-list-card, div[data-testid="agent-card"]').toArray();
                
                for (const card of agentCards) {
                    if (totalLeadsExtracted >= maxLeads) break;

                    const el = $(card);
                    
                    let agentName = el.find('.agent-name, [data-testid="agent-name"]').text().trim() || null;
                    let agency = el.find('.broker-name, [data-testid="broker-name"]').text().trim() || null;
                    
                    // Phone often requires clicking in UI, but sometimes it's in the href 'tel:'
                    let phone = el.find('a[href^="tel:"]').attr('href') || null;
                    if (phone) phone = phone.replace('tel:', '');
                    
                    let experience = el.find('.experience, [data-testid="agent-experience"]').text().trim() || null;
                    let rating = el.find('.rating-score, [data-testid="agent-rating"]').text().trim() || null;
                    let reviewCount = el.find('.review-count, [data-testid="agent-reviews"]').text().trim() || null;
                    
                    let profileHref = el.find('a[data-testid="agent-name"], a.agent-name').attr('href') || null;
                    let profileUrl = profileHref ? `https://www.realtor.com${profileHref}` : null;

                    if (!agentName) continue;

                    const output = {
                        agentName,
                        agency,
                        phone,
                        experience,
                        rating,
                        reviewCount,
                        profileUrl,
                        scrapedAt: new Date().toISOString()
                    };

                    await pushLead(output);
                    leadsOnPage++;
                }
            }

            log.info(`✅ Extracted ${leadsOnPage} broker leads from this page. Total so far: ${totalLeadsExtracted}`);
            
            // Pagination logic
            if (totalLeadsExtracted < maxLeads) {
                // Find next page link
                const nextBtn = $('a.next, a[aria-label="Next"], a[rel="next"]').attr('href');
                if (nextBtn) {
                    let nextUrl = nextBtn.startsWith('http') ? nextBtn : new URL(nextBtn, 'https://www.realtor.com').href;
                    log.info(`Enqueueing next page: ${nextUrl}`);
                    await crawler.addRequests([nextUrl]);
                }
            }
        },
        
        async failedRequestHandler({ request, log }) {
            log.error(`Failed to scrape ${request.url} after multiple retries.`);
        },
    });

    async function pushLead(output) {
        await Actor.pushData(output);
        totalLeadsExtracted++;
        
        // PPE Monetization - $2.50 per 1000 leads
        await Actor.charge({ eventName: 'lead-extracted', count: 1 });
    }

    log.info(`Starting Real Estate Broker Lead Finder for ${directoryUrls.length} start URLs...`);
    
    await crawler.addRequests(directoryUrls);
    armKillSwitch(crawler);
    await crawler.run();
    disarmKillSwitch();

    log.info(`🎉 Finished! Extracted ${totalLeadsExtracted} broker leads.`);
} catch (error) {
    log.error('Actor failed:', error);
    throw error;
}

await Actor.exit();

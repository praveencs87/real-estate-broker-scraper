# Real Estate Broker Lead Finder

**Extract highly valuable B2B profiles of real estate agents, brokers, and agencies directly from Realtor.com directory pages.**

Real estate contact data is a premium commodity for marketing agencies, SaaS companies, and recruiters. This actor uses an advanced scraper powered by `got-scraping` to bypass anti-bot protections and rapidly pull structured lead databases from Realtor.com's agent directories.

## What can this Actor do?

- ✅ **Agent & Brokerage Details** - Extracts the Agent's Name and the Agency/Brokerage they belong to (e.g., "Keller Williams").
- ✅ **Contact Information** - Grabs the public Phone Number of the agent.
- ✅ **Reputation & Experience** - Extracts their overall Star Rating, Total Review Count, and Years of Experience.
- ✅ **High Speed** - Bypasses bot protections using advanced TLS fingerprinting, allowing you to extract thousands of leads rapidly.

## Why use this Actor?

- 🎯 **B2B Lead Generation** - Sell marketing services, CRM software, or photography services directly to active real estate agents.
- 🤝 **Recruiting** - Find top-rated agents with high transaction volumes for your own brokerage.
- 📊 **Market Analysis** - Analyze which brokerages dominate specific cities based on agent count and review volume.

## How to use it

1. Go to Realtor.com and navigate to the "Find a Realtor" section.
2. Search for a specific city (e.g., New York, NY).
3. Copy the URL from your browser (e.g., `https://www.realtor.com/realestateagents/new-york_ny`) and paste it into the **Directory URLs** field.
4. Set the **Max Broker Leads to Extract** limit to prevent massive cities from running endlessly (default is 1000).
5. Click Start!

## How much does it cost?

This actor uses a **Pay-Per-Event (PPE)** pricing model. You only pay for the exact number of leads successfully extracted!
- **$2.50 per 1,000 broker leads extracted.**

## Output Example

When an agent lead is extracted, the actor pushes this data to your dataset:

```json
{
  "agentName": "Jane Doe",
  "agency": "Keller Williams Realty",
  "phone": "(555) 123-4567",
  "experience": "12 years",
  "rating": "4.9",
  "reviewCount": "145",
  "profileUrl": "https://www.realtor.com/realestateagents/jane-doe_12345",
  "scrapedAt": "2023-10-25T15:00:00.000Z"
}
```

---
id: meta-guide
title: Meta Guide
order: 10
---

## Meta Management Platform — Implementation Plan

### 1. Project Goal

Build a centralized, multi-tenant Meta Management Platform that allows an organization/agency to connect and manage multiple businesses, websites, Meta assets, website tracking, events, Conversions API, audiences, advertising accounts, campaigns, ads, and analytics from one application.

#### Initial Platform Scope

- Meta only
- Multiple organizations/workspaces
- Multiple clients per organization
- Multiple websites per client
- Multiple Meta Business assets
- Website tracking
- Meta Pixel / Dataset
- Events
- Conversions API (CAPI)
- Event deduplication
- Custom conversions
- Audiences
- Ad Accounts
- Campaigns
- Ad Sets
- Ads
- Analytics
- Diagnostics
- Webhooks
- Secure token management

---

## 2. High-Level Architecture

```text
                         META MANAGEMENT PLATFORM
                                    |
                    +---------------+---------------+
                    |                               |
              PLATFORM CORE                    META INTEGRATION
                    |                               |
        +-----------+-----------+          +--------+--------+
        |           |           |          |        |        |
   Organizations  Clients    Websites    OAuth   Tracking   Ads
                                                |        |
                                                |        +-- Campaigns
                                                |        +-- Ad Sets
                                                |        +-- Ads
                                                |
                                                +-- Pixel/Dataset
                                                +-- Events
                                                +-- CAPI
                                                +-- Audiences
                                                +-- Conversions
                                                +-- Webhooks
```

---

## 3. Multi-Tenant Structure

The application should not be designed around one Meta Business.

Recommended hierarchy:

```text
Organization
    |
    +-- Users
    |
    +-- Clients
           |
           +-- Websites
           |
           +-- Meta Connections
                  |
                  +-- Business Portfolios
                  +-- Ad Accounts
                  +-- Datasets / Pixels
                  +-- Pages
                  +-- Instagram Accounts
                  +-- Audiences
                  +-- Campaigns
```

Example:

```text
Your Agency
|
+-- Client A
|   +-- site-a.com
|   +-- site-b.com
|   +-- Meta Business A
|
+-- Client B
|   +-- site-c.com
|   +-- Meta Business B
|
+-- Client C
    +-- site-d.com
    +-- site-e.com
    +-- Meta Business C
```

---

## 4. Meta Concepts to Understand Before Development

Before implementation, understand these concepts in this order:

1. Meta Developer App
2. Meta Business Portfolio
3. Business Login / OAuth
4. Access Tokens
5. Meta Permissions
6. Business Assets
7. Ad Accounts
8. Pixel / Dataset
9. Events
10. Event Parameters
11. Browser Pixel
12. Conversions API
13. Event IDs
14. Event Deduplication
15. Event Matching
16. Custom Conversions
17. Audiences
18. Campaigns
19. Ad Sets
20. Ads
21. Webhooks
22. Insights / Reporting
23. Attribution
24. Rate Limits
25. App Review
26. Business Verification
27. Privacy and Consent
28. API Security

---

## 5. Meta Developer App

Create a Meta Developer App for the platform.

Required application-level configuration will generally include:

```env
META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=
META_WEBHOOK_VERIFY_TOKEN=
```

#### Security

- `META_APP_SECRET` must never be exposed to frontend code.
- Never commit secrets to Git.
- Use environment variables or a secrets manager.
- Never log access tokens or app secrets.

---

## 6. OAuth / Business Connection

The first Meta feature to implement should be the connection flow.

### Flow

```text
Your Platform
      |
      v
Connect Meta
      |
      v
Meta Authorization
      |
      v
User authenticates
      |
      v
Meta redirects to callback
      |
      v
Laravel callback
      |
      v
Validate authorization
      |
      v
Obtain/store authorization information
      |
      v
Discover available Meta assets
      |
      v
User selects assets
      |
      v
Connection completed
```

### Required Platform Configuration

```env
META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=
```

### Database

```text
meta_connections

id
organization_id
meta_user_id
access_token_encrypted
token_expires_at
status
created_at
updated_at
```

Tokens must be encrypted at rest.

Do not store customer-specific access tokens in `.env`.

---

## 7. Meta Asset Discovery

After a connection is established, discover the assets available to the authorized business.

Potential assets include:

- Business Portfolios
- Ad Accounts
- Pages
- Instagram Accounts
- Pixels / Datasets
- Catalogs
- Audiences
- Other assets supported by the permissions granted to the application

Recommended tables:

```text
meta_businesses
meta_ad_accounts
meta_pages
meta_instagram_accounts
meta_datasets
meta_catalogs
```

Store Meta IDs as external identifiers.

---

## 8. Website Management

Websites are first-class entities in the platform.

### Website

```text
websites

id
client_id
name
domain
status
created_at
updated_at
```

Each website can have a Meta tracking configuration.

```text
website_meta_tracking

id
website_id
meta_dataset_id
browser_tracking_enabled
capi_enabled
status
created_at
updated_at
```

Conceptually:

```text
Website
    |
    +-- Meta Dataset / Pixel
    |
    +-- Browser Tracking
    |
    +-- Conversions API
    |
    +-- Event Configuration
```

---

## 9. Tracking SDK

Create a first-party JavaScript SDK for websites managed by the platform.

Example:

```html
<script src="https://yourplatform.com/sdk.js"></script>
```

Example usage:

```javascript
Marketing.track("PageView");
```

Example event:

```javascript
Marketing.track("Purchase", {
    value: 999,
    currency: "INR"
});
```

Architecture:

```text
Website
   |
   v
Your Tracking SDK
   |
   v
Your Laravel API
   |
   +----------------+
   |                |
   v                v
Meta Pixel         CAPI
```

The SDK should not contain application secrets or sensitive Meta credentials.

---

## 10. Events

An event represents a user action.

Examples:

- PageView
- ViewContent
- Search
- Lead
- CompleteRegistration
- AddToCart
- InitiateCheckout
- Purchase

The platform should support both:

#### Standard Events

Events supported by Meta.

#### Custom Events

Business-specific events where appropriate.

Example:

```text
Event:
VideoWatched

Website:
example.com

Trigger:
Video watched for more than 50%

Parameters:
video_id
duration
```

---

## 11. Event Parameters

Events can contain additional information.

Example:

```text
Purchase

value       -> order.total
currency    -> order.currency
content_ids -> product.id
order_id    -> order.id
```

Create an event mapping system.

Example:

```text
event_configurations

id
website_id
event_name
event_type
status
created_at
updated_at
```

And:

```text
event_parameter_mappings

id
event_configuration_id
meta_parameter
source_field
created_at
updated_at
```

This allows different websites to use different internal field names while the platform sends the correct Meta payload.

---

## 12. Browser Tracking

Browser-side tracking uses Meta's website tracking mechanism.

Conceptually:

```text
Browser
   |
   v
Website
   |
   v
Meta Pixel
   |
   v
Meta
```

The browser implementation should be generated/configured through your platform where appropriate.

---

## 13. Conversions API

Server-side tracking should be implemented through Meta's Conversions API.

Architecture:

```text
Website
   |
   v
Laravel Application
   |
   v
Your Tracking Service
   |
   v
Meta Conversions API
```

The platform should create a reusable CAPI service.

Suggested service:

```text
MetaCapiService
```

Responsibilities:

- Build event payload
- Normalize event data
- Generate/preserve event ID
- Send event to Meta
- Handle API errors
- Retry transient failures
- Log requests/results
- Respect rate limits

---

## 14. Browser + CAPI Architecture

For important events, browser and server events may both be sent.

```text
                    Website
                   /                         /                          v           v
             Browser       Server
                 |           |
                 v           v
              Pixel         CAPI
                 \           /
                  \         /
                   v       v
                       Meta
```

Both sides need a consistent event identity/deduplication strategy.

---

## 15. Event Deduplication

Example:

```text
Browser:

Purchase
event_id = abc123


Server:

Purchase
event_id = abc123
```

The same real-world conversion must not be counted twice simply because it was sent through both browser and server channels.

Create an internal event model:

```text
tracking_events

id
website_id
event_name
event_id
source
payload
status
sent_at
error
created_at
updated_at
```

Use queues for reliable event delivery.

---

## 16. Event Matching

The platform should understand Meta's event matching requirements.

Important considerations:

- Data normalization
- Appropriate user identifiers
- Hashing requirements
- Consent
- Data minimization
- Privacy requirements
- Event quality
- Matching quality

Do not collect or transmit unnecessary personal data.

---

## 17. Custom Conversions

Build a module for managing custom conversions supported by Meta.

Example:

```text
Premium Purchase

Event:
Purchase

Condition:
product_type = premium

Website:
example.com
```

Keep these concepts separate:

```text
Event
Custom Event
Custom Conversion
Campaign Result
```

They are not the same thing.

---

## 18. Audiences

Create an audience management module.

Potential categories include:

- Custom Audiences
- Website audiences
- Customer audiences
- Engagement audiences
- Lookalike / similar audience capabilities

Start with:

1. List audiences
2. View audience details
3. Create audience where API permissions support it
4. Update/delete where supported
5. Sync status

Do not assume every audience type is available to every account or API version.

---

## 19. Ad Account Management

After tracking is stable, implement advertising.

Hierarchy:

```text
Ad Account
    |
    +-- Campaign
          |
          +-- Ad Set
                |
                +-- Ad
```

Database:

```text
meta_ad_accounts

id
organization_id
meta_business_id
meta_ad_account_id
name
currency
timezone
status
created_at
updated_at
```

---

## 20. Campaigns

Start with read-only reporting.

Then add:

- Create
- Update
- Pause
- Resume
- Duplicate

Campaign contains the high-level marketing outcome/objective.

Do not initially implement every Meta campaign option.

---

## 21. Ad Sets

Ad Sets typically contain settings such as:

- Audience
- Budget
- Schedule
- Placements
- Optimization
- Conversion location
- Bid strategy

Implementation order:

```text
READ
  |
CREATE
  |
UPDATE
  |
PAUSE / RESUME
```

---

## 22. Ads and Creatives

Manage:

- Ads
- Creatives
- Primary text
- Headline
- Description
- CTA
- Media
- Destination URL

Recommended future feature:

```text
Creative Library
```

for reusable images/videos/copy.

---

## 23. Analytics

Build a unified Meta analytics dashboard.

Example:

```text
META ANALYTICS

Spend                 ₹12.4L
Impressions            8.2M
Reach                  4.1M
Clicks                  182K
CTR                     2.21%
Leads                  14.8K
Purchases               2.4K
Revenue                ₹38.4L
ROAS                    3.09x
```

Filters:

- Organization
- Client
- Website
- Ad Account
- Campaign
- Date range

---

## 24. Attribution

The platform should eventually connect:

```text
Ad
 |
 v
Click
 |
 v
Website
 |
 v
Session
 |
 v
Event
 |
 v
Lead
 |
 v
Purchase
```

Capture and store appropriate acquisition information such as:

- UTM source
- UTM medium
- UTM campaign
- UTM content
- Landing page
- Session
- Campaign/ad identifiers where applicable
- Conversion event

Keep your own attribution data separate from Meta's reported attribution.

---

## 25. Webhooks

Implement Meta webhooks for supported products/events.

Architecture:

```text
Meta
  |
  v
Webhook Endpoint
  |
  v
Laravel
  |
  v
Queue
  |
  v
Worker
  |
  v
Database
  |
  v
Dashboard
```

Suggested components:

```text
MetaWebhookController
MetaWebhookService
WebhookEvent
WebhookJob
```

Validate webhook requests according to Meta's requirements.

---

## 26. Queue Architecture

Meta API calls should not all happen synchronously.

Use Laravel queues.

#### Incoming

```text
Meta
  |
Webhook
  |
Laravel
  |
Queue
  |
Worker
  |
Database
```

#### Outgoing

```text
Admin
  |
Laravel
  |
Queue
  |
Meta API
  |
Result
  |
Database
```

Use retries for transient errors.

---

## 27. Diagnostics

Create a Tracking Health page.

Example:

```text
example.com

Pixel/Dataset          ✓ Healthy
CAPI                   ✓ Healthy
Events                 ✓ Receiving
Deduplication          ✓ Healthy
Event Matching         ✓ Good

Warnings
--------------------------------
- Purchase event missing value
- 12% events missing event_id
- CAPI delivery delayed
```

Also create an API/event log.

---

## 28. Security

Critical rules:

#### Never expose

- Meta App Secret
- Access Tokens
- Webhook secrets
- Internal encryption keys

to browser clients.

#### Token storage

Use encrypted database storage for customer-specific Meta tokens.

#### Logging

Never log:

- Access tokens
- App secrets
- Sensitive user data

#### Application architecture

```text
Browser
   |
   v
Laravel API
   |
   +--> Encrypted Token Store
   |
   +--> Meta API
```

---

## 29. Permissions / Roles

Recommended roles:

```text
Super Admin
Organization Admin
Marketing Manager
Analyst
Developer
Client
```

Example:

```text
Developer
✓ Tracking
✓ Events
✓ CAPI
✕ Billing
✕ Campaign deletion

Analyst
✓ Analytics
✓ Reports
✕ Modify campaigns

Client
✓ Own websites
✓ Own reports
✕ Other clients
```

---

## 30. Recommended Laravel Service Layer

Do not place raw Meta API calls directly in controllers.

Recommended services:

```text
MetaAuthService
MetaBusinessService
MetaAssetService
MetaAdAccountService
MetaDatasetService
MetaTrackingService
MetaEventService
MetaCapiService
MetaAudienceService
MetaConversionService
MetaCampaignService
MetaAdSetService
MetaAdService
MetaCreativeService
MetaInsightsService
MetaWebhookService
```

Controllers should call these services rather than implementing Meta API logic themselves.

---

## 31. Suggested Database Structure

Initial foundation:

```text
users
organizations
organization_users
clients
websites

meta_connections
meta_businesses
meta_ad_accounts
meta_datasets
meta_pages
meta_instagram_accounts
```

Tracking:

```text
tracking_events
tracking_event_parameters
tracking_event_logs
event_configurations
event_parameter_mappings
```

Meta marketing:

```text
meta_custom_conversions
meta_audiences
meta_campaigns
meta_ad_sets
meta_ads
meta_creatives
meta_insights
```

Infrastructure:

```text
webhook_events
api_logs
```

Do not create every table on day one. Add them as each module is implemented.

---

## 32. Recommended API Structure

Your own Laravel API could be organized as:

```text
/api/v1

/auth
    /meta
        /connect
        /callback
        /disconnect

/organizations

/clients

/websites

/meta
    /connections
    /businesses
    /assets
    /ad-accounts
    /datasets
    /events
    /conversions
    /audiences
    /campaigns
    /ad-sets
    /ads
    /creatives
    /insights

/tracking
    /events
    /configurations

/webhooks
    /meta
```

---

## 33. Environment Configuration

Application-level secrets should be kept in environment configuration or a secrets manager.

Example:

```env
META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=
META_WEBHOOK_VERIFY_TOKEN=
```

Do not use `.env` for customer-specific:

```text
Access Tokens
Business IDs
Ad Account IDs
Dataset IDs
Campaign IDs
Audience IDs
```

Those belong in your database because each organization/client may have different values.

---

## 34. Implementation Phases

### Phase 0 — Meta Learning & Developer Setup

- Create Meta Developer App
- Create test business
- Create test assets
- Learn OAuth
- Learn permissions
- Learn Graph/Marketing APIs
- Learn Pixel/Dataset
- Learn Events
- Learn CAPI

### Phase 1 — Platform Foundation

- Authentication
- Organizations
- Clients
- Websites
- Roles/permissions
- Database foundation

### Phase 2 — Meta OAuth

- Connect Meta
- Callback
- Token storage
- Token encryption
- Connection status
- Disconnect

### Phase 3 — Asset Discovery

- Business Portfolio
- Ad Accounts
- Datasets/Pixels
- Pages
- Instagram accounts
- Asset selection
- Asset synchronization

### Phase 4 — Tracking

- Website registration
- Tracking SDK
- Standard events
- Event configuration
- Event parameter mapping

### Phase 5 — CAPI

- CAPI service
- Event payload builder
- Event IDs
- Deduplication
- Matching data
- Queue
- Retry handling
- Logging

### Phase 6 — Diagnostics

- Event logs
- Delivery status
- Errors
- Tracking health
- CAPI health
- Event matching diagnostics

### Phase 7 — Conversions & Audiences

- Custom conversions
- Custom audiences
- Audience synchronization

### Phase 8 — Advertising

- Ad Accounts
- Campaigns
- Ad Sets
- Ads
- Creatives

### Phase 9 — Analytics

- Insights
- Campaign reporting
- Conversion reporting
- ROAS
- Cost per result
- Filters

### Phase 10 — Attribution

- UTM capture
- Sessions
- Acquisition tracking
- Conversion attribution
- First-touch reporting
- Last-touch reporting

### Phase 11 — Production

- Meta App Review where required
- Business verification where required
- Security audit
- Rate-limit handling
- Monitoring
- Error alerts
- Backup
- Audit logs

---

## 35. Recommended Development Order

Do not start by building Ads Manager.

Build in this exact conceptual order:

```text
Organization
     ↓
Client
     ↓
Website
     ↓
Meta Connection
     ↓
Meta Business
     ↓
Meta Assets
     ↓
Dataset / Pixel
     ↓
Events
     ↓
Browser Tracking
     ↓
CAPI
     ↓
Deduplication
     ↓
Diagnostics
     ↓
Conversions
     ↓
Audiences
     ↓
Ad Account
     ↓
Campaign
     ↓
Ad Set
     ↓
Ad
     ↓
Analytics
     ↓
Attribution
```

This order minimizes architectural rework.

---

## 36. V1 Scope

The first production-ready version should focus on:

```text
✓ Organizations
✓ Clients
✓ Websites
✓ Meta OAuth
✓ Meta connections
✓ Asset discovery
✓ Ad accounts
✓ Datasets/Pixels
✓ Browser tracking
✓ Standard events
✓ Event parameters
✓ CAPI
✓ Event IDs
✓ Deduplication
✓ Event logs
✓ Diagnostics
✓ Basic conversions
✓ Basic audiences
✓ Basic ad reporting
```

Then add advanced Ads management after the tracking infrastructure is stable.

---

## 37. Key Architectural Principle

Do not build your platform as a simple Meta API wrapper.

Build an abstraction layer:

```text
                     YOUR PLATFORM
                          |
                     Organization
                          |
                       Website
                          |
                 Tracking Abstraction
                          |
                     Meta Adapter
                          |
                     Meta APIs
```

This lets Meta be the first integration without forcing the entire database and tracking architecture to mirror Meta's internal structure.

Later:

```text
Website
   |
   +---- Meta Adapter
   |
   +---- Google Adapter
   |
   +---- TikTok Adapter
   |
   +---- LinkedIn Adapter
```

Your own event model remains stable while each advertising platform has its own adapter.

---

## 38. Final Recommendation

Before starting Laravel migrations/controllers, complete these three design documents:

#### Document 1 — Meta Architecture

Define:

- Meta App
- OAuth
- Permissions
- Tokens
- Businesses
- Assets
- Tracking
- CAPI
- Ads

#### Document 2 — Database ERD

Define relationships between:

```text
Organization
Client
Website
Meta Connection
Meta Business
Ad Account
Dataset
Event
Audience
Campaign
Ad Set
Ad
```

#### Document 3 — API Specification

Define:

```text
Authentication
Meta OAuth
Asset synchronization
Tracking
Events
CAPI
Audiences
Conversions
Ads
Analytics
Webhooks
```

Only after these are finalized should implementation begin.

> **Important:** Meta's API names, permissions, authentication flows, and available capabilities can change. Before implementing production functionality, verify each permission and endpoint against Meta's current developer documentation and the current API version.

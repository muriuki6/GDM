# GDM Prototype Guide

## Overview
This is a high-fidelity mobile app prototype for **Gikomba Digital Marketplace (GDM)** - a managed marketplace for quality second-hand clothing (mitumba) with integrated circular economy features.

## How to Navigate the Prototype

### 1. Welcome Screen
- **Purpose**: Introduces GDM's value proposition
- **Key Messages**: 
  - M-Pesa Escrow Protection
  - Circular Economy System
  - Vendor Support
- **Action**: Tap "Get Started" to enter the app

### 2. Home Screen (Shop)
- **Features**:
  - Search bar for products
  - Eco-economy impact banner (shows community waste diverted)
  - Category filters
  - Product grid with grade badges and service life indicators
  - Bottom navigation (Shop / My Closet / Vendor)
- **Demo Flow**: Tap any product card to view details

### 3. Product Detail Page
- **Highlights**:
  - **Garment Health & Service Life**: Progress bar showing estimated lifespan (e.g., 18 months for denim jacket)
  - **Digital Product Passport (DPP)**: Shows fabric type, origin bale, importer ID, KEBS certification, and transparency score
  - **Quality Verification**: AI-detected defects or "Verified by GDM Hub" badge
  - **AI Fit Tool**: Button to access sizing comparison
- **Actions**:
  - Tap "Find My Perfect Fit" → AI Sizing Tool
  - Tap "Buy Now" → M-Pesa Payment Modal

### 4. AI Sizing & Fit Tool
- **Step 1 - Input Method**: Choose between manual measurements or photo upload
- **Step 2 - Enter Data**: Input height and weight
- **Step 3 - Results**: 
  - Match Score (e.g., 95% Excellent Fit)
  - Detailed comparison of chest, length, shoulders with actual garment measurements
  - "Verified by GDM Hub" badge to build trust
- **Key Message**: No "wash-wash" (fakes) - real measurements from Quality Control Hub

### 5. My Sustainable Closet
- **Features**:
  - **Eco-Credit Balance**: Shows total GDM Points (1 Point = 1 Ksh)
  - **Impact Stats**: kg of waste diverted, number of returns
  - **Active Items**: List of user's purchases with:
    - Service life countdown (days remaining)
    - Progress bar
    - "Return & Earn Points" button for items near expiry
  - **How It Works**: 4-step circular economy explanation
- **Key Message**: Demonstrates the return-for-points system that prevents textile waste

### 6. Vendor Dashboard
- **For Gikomba Traders**:
  - **Total Sales**: Lifetime revenue (e.g., Ksh 487,500)
  - **Escrow Pending**: Funds awaiting buyer confirmation
  - **Credit Score**: Based on sales history (used for bank loans)
  - **Compliance Rating**: KEBS adherence percentage
  - **Export Ledger**: Button to download verified sales history for loan applications
  - **Recent Transactions**: Shows escrow status (In Escrow / Paid Out)
- **Key Message**: Formalization = access to banking, safer operations, government recognition

### 7. M-Pesa Payment Modal
- **Step 1 - Phone Input**: Enter M-Pesa number
- **Step 2 - STK Push Sent**: Simulates waiting for user to enter PIN on phone
- **Step 3 - Success**: Shows order ID and escrow release timeline (24 hours)
- **Key Message**: Escrow protection - vendor only gets paid after buyer confirms satisfaction

## Pitch Presentation Tips

### Opening (Welcome Screen)
*"GDM is solving the three fatal flaws in Kenya's Ksh 28 Billion mitumba sector..."*

### Problem Demo (Navigate through features)
1. **Show Product Detail Page**: 
   - *"80% of Kenyans won't buy online - we solve this with the Digital Product Passport showing exact bale origin and KEBS certification"*
   
2. **Show AI Fit Tool**: 
   - *"Our Quality Control Hub measures every garment. The AI compares this to your body - no more returns, no more guessing"*
   
3. **Show Service Life Tracker**: 
   - *"Instead of selling and forgetting, we track the garment's life. When it reaches 6 months for a T-shirt, the app alerts the user..."*

### Solution (My Sustainable Closet)
- *"...and here's where circular economy happens. Return it, earn 500 GDM Points (Ksh 500), and we send it to verified upcyclers. Zero waste to the Nairobi River."*

### Business Case (Vendor Dashboard)
- *"For the 100,000+ traders in Gikomba, every sale creates a digital financial ledger. This vendor has Ksh 487,500 in verified sales - she can export this to Equity Bank for a business loan. That's formalization."*

### Trust Mechanism (M-Pesa Payment)
- *"And because we use M-Pesa Escrow, the buyer is protected. Vendor only gets paid after 24-hour confirmation. This eliminates the inspection hurdle."*

## Design Notes

### Color Palette
- **Primary**: Forest Green `#2D5F3F` - Represents sustainability and trust
- **Secondary**: Clean White and soft Greys - Professional, accessible
- **Accents**: Blue for technology features (AI Fit), Amber for alerts (expiry warnings)

### Typography & Layout
- Mobile-first (max-width: 448px)
- Card-based UI for easy scanning
- Clear hierarchy: Large product images, bold pricing, secondary metadata

### Eco-Modern Aesthetic
- Gradient backgrounds (green-to-emerald for circular features)
- Rounded corners and soft shadows
- Icon-driven communication (Leaf = eco, Shield = trust, TrendingUp = growth)

## Technical Stack (For Reference)
- **Frontend**: React with TypeScript
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Mock Data**: Simulates products, user purchases, vendor stats
- **Future Backend**: Would connect to Supabase for real data persistence

## Mock Data Overview

### Products
- 4 sample items (Denim Jacket, T-Shirt, Wool Coat, Leather Handbag)
- Each has: DPP data, service life (6-36 months), grade (A/B/C), measurements

### User Purchases
- 2 items in "My Closet" with different expiry statuses
- Demonstrates the countdown and points system

### Vendor Stats
- Jane Wanjiru: 342 items sold, 87% credit score, Ksh 487,500 total sales
- Shows real-world financial viability

## Next Steps After Pitch
1. **Pilot Hub**: Set up physical QC Hub in Gikomba
2. **Vendor Onboarding**: Partner with 50-100 early adopters
3. **M-Pesa Integration**: Contract with Safaricom for escrow API
4. **Backend Build**: Supabase for user accounts, transactions, DPP tracking
5. **Upcycling Partnerships**: Sign contracts with textile recyclers

---

**For Questions**: This prototype demonstrates the complete user journey. Navigate freely - all interactions are functional with realistic mock data.

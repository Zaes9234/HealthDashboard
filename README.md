# UltraHuman Health Dashboard

A comprehensive health data dashboard for UltraHuman devices, providing detailed insights into sleep, activity, heart rate, and glucose monitoring.

## Features

- **Overview Dashboard**: Real-time health metrics at a glance
- **Sleep Analysis**: Detailed sleep stages, efficiency, and recovery tracking
- **Activity Monitoring**: Steps, calories, distance, and fitness trends
- **Heart Rate Analysis**: HRV, zones, and cardiovascular health insights
- **Glucose Monitoring**: Blood glucose trends and metabolic health

## Technology Stack

- **Frontend**: Next.js 15 with TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React
- **API Integration**: Axios with UltraHuman Partnership API

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   Create a `.env.local` file in the root directory:
   ```env
   ULTRAHUMAN_API_KEY=your_api_key_here
   ULTRAHUMAN_BASE_URL=https://partner.ultrahuman.com/api/v1
   ```

3. **Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── activity/          # Activity analysis page
│   ├── glucose/           # Glucose monitoring page
│   ├── heart-rate/        # Heart rate analysis page
│   ├── sleep/             # Sleep analysis page
│   └── layout.tsx         # Root layout with navigation
├── components/            # Reusable React components
│   ├── charts/            # Chart components for data visualization
│   ├── dashboard/         # Dashboard-specific components
│   ├── layout/            # Layout components
│   └── ui/                # UI components (cards, etc.)
├── lib/                   # Utility libraries
│   ├── ultrahuman-api.ts  # API integration layer
│   └── utils.ts           # General utilities
└── types/                 # TypeScript type definitions
    └── ultrahuman.ts      # UltraHuman data types
```

## API Integration

The dashboard integrates with the UltraHuman Partnership API to fetch:

- **Sleep Data**: Duration, stages (deep, light, REM), efficiency, HRV
- **Movement Data**: Steps, distance, calories, active minutes, VO2 Max
- **Heart Rate Data**: Resting HR, HRV, max HR, real-time readings
- **Glucose Data**: Average levels, variability, time in range, CGM readings

## Data Visualization

- **Interactive Charts**: Line charts, bar charts, and area charts using Recharts
- **Real-time Updates**: Live data streaming and periodic refreshes
- **Responsive Design**: Optimized for desktop and mobile viewing
- **Dark Mode Support**: Automatic theme detection and manual toggle

## Features by Page

### Dashboard (/)
- Health overview cards with key metrics
- Quick navigation to detailed analysis pages
- Recent trends for sleep and activity
- Date range selection (7, 30, 90 days)

### Sleep Analysis (/sleep)
- Sleep duration and efficiency trends
- Sleep stage breakdown (deep, light, REM)
- Recovery index tracking
- Sleep quality insights

### Activity Analysis (/activity)
- Daily steps and activity trends
- Calories burned tracking
- Distance and active minutes
- VO2 Max progression (when available)

### Heart Rate Analysis (/heart-rate)
- Resting, average, and max heart rate trends
- Heart Rate Variability (HRV) analysis
- Real-time heart rate data
- Heart rate zone breakdown

### Glucose Monitoring (/glucose)
- Average glucose level trends
- Time in range analysis
- Glucose variability tracking
- Real-time CGM readings

## Authentication

The application uses bearer token authentication with the UltraHuman API. Ensure your API key has the necessary scopes:

- `ring_recovery`: Sleep, movement, heart rate, HRV data
- `cgm_metabolic`: Glucose and metabolic data
- `profile`: Basic user profile information

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `ULTRAHUMAN_API_KEY` | Your UltraHuman Partnership API key | Yes |
| `ULTRAHUMAN_BASE_URL` | API base URL (default: https://partner.ultrahuman.com/api/v1) | No |

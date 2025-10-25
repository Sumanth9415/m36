# FoodLink Email Setup Guide (Nodemailer + Gmail)

## Required Environment Variables

Create a `.env` file in the `server` directory with these variables:

```env
# Gmail Configuration (Required for email sending)
GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/foodloop

# JWT Secret
JWT_SECRET=your_jwt_secret_key

# Google AI Configuration
GOOGLE_AI_API_KEY=your_google_ai_api_key
```

## How to Get Gmail App Password:

1. **Enable 2-Factor Authentication** on your Google account
2. Go to **Google Account settings** → **Security** → **App passwords**
3. Click **"Generate app password"**
4. Select **"Mail"** as the app type
5. Copy the generated 16-character password
6. Use this password as `GMAIL_APP_PASSWORD` (NOT your regular Gmail password)

## Testing the Email System:

1. Set up your `.env` file with Gmail credentials
2. Run the test script:
   ```bash
   cd server
   node test-email.js
   ```

## Current NGO Email Addresses:

The system is configured to send emails to:
- kagithashraddha@gmail.com
- aravind050906@gmail.com
- nandiniboggarapu35@gmail.com

## How It Works:

When a donor creates a donation through the API:
1. The donation is saved to the database
2. Emails are automatically sent to all 3 NGO addresses via Gmail SMTP
3. Real-time notifications are sent via WebSocket
4. Results are logged for monitoring

## Email Features:

- ✅ **Professional HTML design** with FoodLink branding
- ✅ **Text fallback** for email clients that don't support HTML
- ✅ **Emoji icons** for better visual appeal
- ✅ **Responsive design** that works on all devices
- ✅ **Call-to-action button** to view donation details
- ✅ **Detailed donation information** (item, quantity, location, expiry)
- ✅ **Error handling** with detailed logging

## Advantages of Nodemailer + Gmail:

- ✅ **Free** - No monthly costs like SendGrid
- ✅ **Reliable** - Gmail's infrastructure
- ✅ **Simple setup** - Just need Gmail credentials
- ✅ **No API limits** - Send as many emails as needed
- ✅ **Professional appearance** - Emails come from your Gmail account

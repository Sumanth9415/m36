const nodemailer = require('nodemailer');

// Create reusable transporter object using Gmail SMTP
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD // Use App Password, not regular password
    }
  });
};

/**
 * Send emails to specific NGO email addresses when a donation is created
 * @param {Object} donation - The donation object with details
 * @param {Array} ngoEmails - Array of NGO email addresses to notify
 */
const sendDonationNotificationToNGOs = async (donation, ngoEmails) => {
  try {
    const transporter = createTransporter();
    
    // Verify transporter configuration
    await transporter.verify();
    console.log('✅ Gmail SMTP connection verified successfully');

    const subject = `New Food Donation Available - ${donation.itemName}`;
    
    // Build a nice HTML email
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #2C5282; margin: 0;">🍽️ FoodLink</h1>
          <p style="color: #4A5568; margin: 5px 0;">Connecting Food Donors with NGOs</p>
        </div>
        
        <h2 style="color: #2C5282; text-align: center;">New Food Donation Available</h2>
        
        <div style="background-color: #F7FAFC; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2C5282;">
          <h3 style="color: #4A5568; margin-top: 0;">📦 Donation Details:</h3>
          <ul style="list-style: none; padding: 0; margin: 0;">
            <li style="margin: 8px 0;"><strong>🍎 Item:</strong> ${donation.itemName}</li>
            <li style="margin: 8px 0;"><strong>📊 Quantity:</strong> ${donation.quantity}</li>
            <li style="margin: 8px 0;"><strong>🏷️ Category:</strong> ${donation.category}</li>
            <li style="margin: 8px 0;"><strong>🥘 Food Type:</strong> ${donation.foodType}</li>
            <li style="margin: 8px 0;"><strong>📅 Expiry Date:</strong> ${new Date(donation.expiryDate).toLocaleDateString()}</li>
            <li style="margin: 8px 0;"><strong>📍 Pickup Location:</strong> ${donation.pickupLocation.address}</li>
            ${donation.description ? `<li style="margin: 8px 0;"><strong>📝 Description:</strong> ${donation.description}</li>` : ''}
          </ul>
        </div>

        <div style="margin: 20px 0; padding: 15px; background-color: #E6FFFA; border-radius: 8px;">
          <p style="margin: 0; color: #234E52;">
            <strong>🎯 Action Required:</strong> A new food donation has been created and is available for pickup.
            To claim this donation, please log in to your NGO dashboard and view the donation details.
          </p>
        </div>

        <div style="background-color: #EBF8FF; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #2B6CB0;">
            <strong>⚡ Important:</strong> Donations are claimed on a first-come, first-served basis. 
            Log in soon to ensure you don't miss this opportunity to help those in need.
          </p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="#" style="background-color: #2C5282; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            🚀 View Donation Details
          </a>
        </div>

        <div style="margin-top: 30px; font-size: 12px; color: #718096; text-align: center;">
          <p>This is an automated message from FoodLink. Please do not reply to this email.</p>
          <p>© 2024 FoodLink - Making Food Waste a Thing of the Past</p>
        </div>
      </div>
    `;

    // Text version for email clients that don't support HTML
    const textContent = `
🍽️ FoodLink - New Food Donation Available

📦 Donation Details:
🍎 Item: ${donation.itemName}
📊 Quantity: ${donation.quantity}
🏷️ Category: ${donation.category}
🥘 Food Type: ${donation.foodType}
📅 Expiry Date: ${new Date(donation.expiryDate).toLocaleDateString()}
📍 Pickup Location: ${donation.pickupLocation.address}
${donation.description ? `📝 Description: ${donation.description}` : ''}

🎯 Action Required: A new food donation has been created and is available for pickup.
To claim this donation, please log in to your NGO dashboard and view the donation details.

⚡ Important: Donations are claimed on a first-come, first-served basis. 
Log in soon to ensure you don't miss this opportunity to help those in need.

This is an automated message from FoodLink. Please do not reply to this email.
© 2024 FoodLink - Making Food Waste a Thing of the Past
    `.trim();

    // Send emails to all specified NGO addresses
    const emailPromises = ngoEmails.map(async (email) => {
      try {
        const mailOptions = {
          from: {
            name: 'FoodLink',
            address: process.env.GMAIL_USER
          },
          to: email,
          subject,
          html: htmlContent,
          text: textContent
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent to ${email}:`, info.messageId);
        return { email, success: true, messageId: info.messageId };
      } catch (error) {
        console.error(`❌ Error sending email to ${email}:`, error.message);
        return { email, success: false, error: error.message };
      }
    });

    // Wait for all emails to be sent
    const results = await Promise.all(emailPromises);
    
    // Log summary
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    
    console.log(`📊 Email notification summary: ${successful} sent successfully, ${failed} failed`);
    
    return {
      totalSent: ngoEmails.length,
      successful,
      failed,
      results
    };

  } catch (error) {
    console.error('❌ Error in sendDonationNotificationToNGOs:', error.message);
    return {
      totalSent: 0,
      successful: 0,
      failed: ngoEmails.length,
      error: error.message
    };
  }
};

module.exports = {
  sendDonationNotificationToNGOs
};
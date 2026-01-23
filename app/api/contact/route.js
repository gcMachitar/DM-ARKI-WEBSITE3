import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req) {
  try {
    // Check if API key is configured
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { name, email, message } = await req.json();

    // Validate inputs
    if (!name || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email address' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    
    console.log(`[Contact] Sending email from ${name} (${email})`);
    
    // Send email to DM Architect
    const adminResponse = await resend.emails.send({
      from: fromEmail,
      to: 'gianmachitar10@gmail.com',
      subject: `New Contact Form Submission from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #425a1C;">New Contact Form Submission</h2>
          <div style="background-color: #D1E5B5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Message:</strong></p>
            <p style="white-space: pre-wrap;">${message}</p>
          </div>
          <p style="color: #666; font-size: 12px;">This email was sent from your DM Architect website contact form.</p>
        </div>
      `
    });

    console.log('[Contact] Admin email response:', adminResponse);

    // Check if email was sent successfully
    if (adminResponse.error) {
      console.error('[Contact] Email error:', adminResponse.error);
      return new Response(
        JSON.stringify({ error: 'Failed to send message. Please try again.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Send user confirmation email in background (don't wait for it)
    resend.emails.send({
      from: fromEmail,
      to: email,
      subject: 'We Received Your Message - DM Architect Design+ Interiors',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #425a1C;">Thank You, ${name}!</h2>
          <p>We've received your message and really appreciate you reaching out to DM Architect Design+ Interiors.</p>
          <div style="background-color: #D1E5B5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Your Message:</strong></p>
            <p style="white-space: pre-wrap;">${message}</p>
          </div>
          <p>Our team will review your inquiry and get back to you as soon as possible. If your matter is urgent, feel free to reach out to us directly.</p>
          <p style="margin-top: 30px;">
            <strong>Best regards,</strong><br/>
            DM Architect Design+ Interiors<br/>
            Tagum City, Apokon
          </p>
          <p style="color: #666; font-size: 12px; border-top: 1px solid #ccc; padding-top: 20px;">
            © ${new Date().getFullYear()} DM Architect Design+ Interiors. All rights reserved.
          </p>
        </div>
      `
    }).catch(err => console.log('[Contact] User confirmation skipped:', err.message));

    console.log('[Contact] Message sent successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Thank you for your message! We will get back to you soon.' 
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Contact] Unexpected error:', error.message);
    return new Response(
      JSON.stringify({ error: 'Failed to send message. Please try again.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Create this file: /app/api/send-email/route.ts (for App Router)
// OR /pages/api/send-email.ts (for Pages Router)

// APP ROUTER VERSION (/app/api/send-email/route.ts):
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

// Initialize Resend (you can also use SendGrid or other providers)
const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: NextRequest) {
  try {
    const { to, subject, html,} = await request.json();

    // Validate required fields
    if (!to || !subject || !html) {
      return NextResponse.json(
        { message: 'Missing required fields: to, subject, html' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return NextResponse.json(
        { message: 'Invalid email address' },
        { status: 400 }
      );
    }

    // Send email using Resend
    const { data, error } = await resend.emails.send({
      from: process.env.FROM_EMAIL || 'HR Team <noreply@yourcompany.com>',
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error('Resend error:', error);
      return NextResponse.json(
        { message: 'Failed to send email', error: error.message },
        { status: 500 }
      );
    }

    console.log('Email sent successfully:', { to, subject, messageId: data?.id });

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
      data: {
        messageId: data?.id,
        recipient: to,
        subject
      }
    });

  } catch (error) {
    console.error('Email API error:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PAGES ROUTER VERSION (/pages/api/send-email.ts):
/*
import { NextApiRequest, NextApiResponse } from 'next';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { to, subject, html, applicationId, templateType } = req.body;

    // Validate required fields
    if (!to || !subject || !html) {
      return res.status(400).json({ message: 'Missing required fields: to, subject, html' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }

    // Send email using Resend
    const { data, error } = await resend.emails.send({
      from: process.env.FROM_EMAIL || 'HR Team <noreply@yourcompany.com>',
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error('Resend error:', error);
      return res.status(500).json({ message: 'Failed to send email', error: error.message });
    }

    console.log('Email sent successfully:', { to, subject, messageId: data?.id });

    return res.status(200).json({
      success: true,
      message: 'Email sent successfully',
      data: {
        messageId: data?.id,
        recipient: to,
        subject
      }
    });

  } catch (error) {
    console.error('Email API error:', error);
    return res.status(500).json({ 
      message: 'Internal server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
*/

// ALTERNATIVE: Using SendGrid instead of Resend
/*
import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export async function POST(request: NextRequest) {
  try {
    const { to, subject, html } = await request.json();

    if (!to || !subject || !html) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    const msg = {
      to,
      from: process.env.FROM_EMAIL || 'noreply@yourcompany.com',
      subject,
      html,
    };

    await sgMail.send(msg);

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully'
    });

  } catch (error) {
    console.error('SendGrid error:', error);
    return NextResponse.json(
      { message: 'Failed to send email' },
      { status: 500 }
    );
  }
}
*/
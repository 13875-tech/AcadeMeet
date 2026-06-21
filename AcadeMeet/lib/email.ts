
export interface EmailOptions {
    to: string;
    subject: string;
    body: string;
}

export const sendEmail = async ({ to, subject, body }: EmailOptions): Promise<boolean> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    console.log(`
    ----------------------------------------------------
    [MOCK EMAIL SERVICE]
    To: ${to}
    Subject: ${subject}
    ----------------------------------------------------
    ${body}
    ----------------------------------------------------
    `);

    // In a real app, this would use Resend, SendGrid, or Nodemailer
    return true;
};

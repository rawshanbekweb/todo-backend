import Brevo from "@getbrevo/brevo";

const apiInstance = new Brevo.TransactionalEmailsApi();

apiInstance.setApiKey(
  Brevo.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY as string
);

export const sendVerificationEmail = async (email: string, token: string) => {
  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;

  await apiInstance.sendTransacEmail({
    to: [{ email }],
    sender: { email: "no-reply@todoapp.com", name: "Todo App" },
    subject: "Emailni tasdiqlang",
    htmlContent: `
      <h2>Email tasdiqlash</h2>
      <p>Akkauntingizni tasdiqlash uchun quyidagi havolani bosing:</p>
      <a href="${verifyUrl}">${verifyUrl}</a>
    `,
  });
};

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

  await apiInstance.sendTransacEmail({
    to: [{ email }],
    sender: { email: "no-reply@todoapp.com", name: "Todo App" },
    subject: "Parolni tiklash",
    htmlContent: 
      `<h2>Parolni tiklash</h2>
      <p>Parolni yangilash uchun quyidagi havolani bosing:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>Havola 10 daqiqa amal qiladi.</p>
    `,
  });
};
import * as functions from "firebase-functions";
import fetch from "node-fetch";
import nodemailer from "nodemailer";

const CFG = functions.config();
const slackUrl = CFG.slack?.webhook || "";
const smtpUser = CFG.smtp?.user || "";
const smtpPass = CFG.smtp?.pass || "";
const smtpHost = CFG.smtp?.host || "smtp.office365.com";
const smtpPort = Number(CFG.smtp?.port || 587);
const from = CFG.smtp?.from || "noreply@wms.local";

export async function notifySlack(text:string){
  if (!slackUrl) return;
  await fetch(slackUrl, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ text }) });
}
export async function notifyEmail(to:string[], subject:string, html:string){
  if (!smtpUser) return;
  const tx = nodemailer.createTransport({ host: smtpHost, port: smtpPort, secure: false, auth:{ user: smtpUser, pass: smtpPass } });
  await tx.sendMail({ from, to: to.join(","), subject, html });
}

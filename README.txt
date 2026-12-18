PakEdu | Cloudflare Workers Free + D1 | Windows
1. Install Node.js 24 LTS from https://nodejs.org and use a Cloudflare Free account.
2. Extract the entire ZIP and run Deploy.cmd. Sign in to Cloudflare and approve Wrangler in your own browser. Choose a neutral workers.dev subdomain in Workers & Pages if prompted. Do not use an account subdomain containing the old name.
3. Keep the last PRIVATE URL secret. Open it within 24 hours to create a unique PakEdu password. No Gmail password is needed. If setup expires run Deploy.cmd again. Existing passwords are never reset by the script.
4. Check /admin in a new tab and upload a notice. Check the student URL in a private browser before sharing it. Share ONLY the student URL. There is no ChatGPT login.
5. Keep wrangler.json for redeployments. If pakedu-live already exists, do not overwrite an unrelated database. Verify the database ID in the dashboard first.
The new database starts empty. This does not copy existing posts, accounts or settings. Each new administrator needs a private invite link. No automated email verification or password recovery. Setup links are bearer secrets. Resetting passwords needs operator help.
Use Workers Free only. D1 stores images as chunks. Keep below 500 MB including database overhead. Free limits may interrupt service. Usage display estimates image sizes only. Test with a small notice first.

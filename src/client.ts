import StudentVue from 'studentvue';
import dotenv from 'dotenv';
dotenv.config();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let clientInstance: any | null = null;

export async function getClient() {
  if (!clientInstance) {
    const url = process.env.DISTRICT_URL;
    const username = process.env.STUDENTVUE_USERNAME;
    const password = process.env.STUDENTVUE_PASSWORD;

    if (!url || !username || !password) {
      throw new Error(
        'Missing credentials. Set DISTRICT_URL, STUDENTVUE_USERNAME, and STUDENTVUE_PASSWORD in your .env file.'
      );
    }

    clientInstance = await StudentVue.login(url, { username, password });
  }
  return clientInstance;
}

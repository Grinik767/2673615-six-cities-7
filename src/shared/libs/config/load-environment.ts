import convict from 'convict';
import {config} from 'dotenv';
import process from 'node:process';

export function loadEnvironment<T>(schema: convict.Schema<T>): T {
  const {error} = config();
  if (error && (!('code' in error) || error.code !== 'ENOENT')) {
    throw error;
  }

  const missing = Object.keys(schema).filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. See .env.example.`);
  }

  const settings = convict(schema, {args: []});
  settings.validate({allowed: 'strict'});
  return settings.getProperties();
}

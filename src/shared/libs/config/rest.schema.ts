import convict from 'convict';
import validator from 'convict-format-with-validator';

convict.addFormats(validator);

export type RestSchema = {
  PORT: number;
  DB_HOST: string;
  DB_PORT: number;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
  SALT: string;
  JWT_SECRET: string;
  UPLOAD_DIRECTORY: string;
};

type ImportSchema = Pick<RestSchema, 'DB_HOST' | 'DB_PORT' | 'DB_NAME' | 'DB_USER' | 'DB_PASSWORD' | 'SALT'>;

export const configImportSchema: convict.Schema<ImportSchema> = {
  DB_HOST: {
    doc: 'IP address of the database server',
    format: 'ipaddress',
    env: 'DB_HOST',
    default: null,
  },
  DB_PORT: {
    doc: 'MongoDB port',
    format: 'port',
    env: 'DB_PORT',
    default: null,
  },
  DB_NAME: {
    doc: 'Database name',
    format: String,
    env: 'DB_NAME',
    default: null,
  },
  DB_USER: {
    doc: 'MongoDB username',
    format: String,
    env: 'DB_USER',
    default: null,
    sensitive: true
  },
  DB_PASSWORD: {
    doc: 'MongoDB password',
    format: String,
    env: 'DB_PASSWORD',
    default: null,
    sensitive: true
  },
  SALT: {
    doc: 'Salt for password hashing',
    format: String,
    env: 'SALT',
    default: null,
    sensitive: true,
  },
};

export const configRestSchema: convict.Schema<RestSchema> = {
  ...configImportSchema,
  PORT: {
    doc: 'Port for incoming connections',
    format: 'port',
    env: 'PORT',
    default: null,
  },
  JWT_SECRET: {
    doc: 'Secret for signing JWT',
    format: String,
    env: 'JWT_SECRET',
    default: null,
    sensitive: true,
  },
  UPLOAD_DIRECTORY: {
    doc: 'Directory for uploaded files',
    format: String,
    env: 'UPLOAD_DIRECTORY',
    default: null,
  },
};

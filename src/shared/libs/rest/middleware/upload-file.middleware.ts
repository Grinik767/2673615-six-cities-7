import {NextFunction, Request, Response} from 'express';
import {randomUUID} from 'node:crypto';
import {open, rename, rm} from 'node:fs/promises';
import {join} from 'node:path';
import multer from 'multer';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

const IMAGE_FORMATS = {
  'image/png': {
    extension: 'png',
    signature: Buffer.from('89504e470d0a1a0a', 'hex'),
    endMarker: Buffer.from('0000000049454e44ae426082', 'hex'),
  },
  'image/jpeg': {
    extension: 'jpg',
    signature: Buffer.from('ffd8ff', 'hex'),
    endMarker: Buffer.from('ffd9', 'hex'),
  },
};

export const UPLOAD_PATH = '/upload';

export class UploadFileMiddleware implements Middleware {
  private readonly upload;

  constructor(uploadDirectory: string, fieldName: string) {
    const storage = multer.diskStorage({
      destination: uploadDirectory,
      filename: (_req, _file, callback) => callback(null, `.${randomUUID()}`),
    });
    this.upload = multer({storage}).single(fieldName);
  }

  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.upload(req, res, (error?: unknown) => {
        if (error) {
          reject(new HttpError(StatusCodes.BAD_REQUEST, 'Expected one image in a multipart request'));
          return;
        }
        resolve();
      });
    });
    const file = req.file;
    if (!file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Avatar is required');
    }

    try {
      if (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg') {
        throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Only JPEG and PNG images are supported');
      }

      const {extension, signature, endMarker} = IMAGE_FORMATS[file.mimetype];
      if (file.size <= signature.length + endMarker.length) {
        throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Incomplete JPEG or PNG image');
      }
      const header = Buffer.alloc(signature.length);
      const footer = Buffer.alloc(endMarker.length);
      const image = await open(file.path);
      try {
        await image.read(header);
        await image.read(footer, 0, footer.length, file.size - footer.length);
      } finally {
        await image.close();
      }

      if (!header.equals(signature) || !footer.equals(endMarker)) {
        throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Only JPEG and PNG images are supported');
      }

      const filename = `${file.filename.slice(1)}.${extension}`;
      const filepath = join(file.destination, filename);
      await rename(file.path, filepath);
      file.filename = filename;
      file.path = filepath;
    } catch (error) {
      await rm(file.path, {force: true});
      throw error;
    }
    next();
  }
}

import {NextFunction, Request, Response} from 'express';
import {randomUUID} from 'node:crypto';
import {open, rename, unlink} from 'node:fs/promises';
import {join} from 'node:path';
import multer from 'multer';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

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
      const signature = file.mimetype === 'image/png' ? PNG_SIGNATURE : JPEG_SIGNATURE;
      const header = Buffer.alloc(signature.length);
      const image = await open(file.path);
      try {
        await image.read(header);
      } finally {
        await image.close();
      }

      if (!header.equals(signature) || (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg')) {
        throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Only JPEG and PNG images are supported');
      }

      const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
      const filename = `${file.filename.slice(1)}.${extension}`;
      const filepath = join(file.destination, filename);
      await rename(file.path, filepath);
      file.filename = filename;
      file.path = filepath;
    } catch (error) {
      await unlink(file.path);
      throw error;
    }
    next();
  }
}

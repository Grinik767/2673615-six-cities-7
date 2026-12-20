import {NextFunction, Request, Response} from 'express';
import {open, rm} from 'node:fs/promises';
import {extension} from 'mime-types';
import multer from 'multer';
import {nanoid} from 'nanoid';
import {StatusCodes} from 'http-status-codes';
import {Logger} from '../../logger/index.js';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

const IMAGE_FORMATS = {
  'image/png': {
    signature: Buffer.from('89504e470d0a1a0a', 'hex'),
    endMarker: Buffer.from('0000000049454e44ae426082', 'hex'),
  },
  'image/jpeg': {
    signature: Buffer.from('ffd8ff', 'hex'),
    endMarker: Buffer.from('ffd9', 'hex'),
  },
};

export const UPLOAD_PATH = '/upload';

export class UploadFileMiddleware implements Middleware {
  private readonly upload;

  constructor(
    uploadDirectory: string,
    private readonly fieldName: string,
    private readonly logger: Logger,
    private readonly options: {required?: boolean} = {},
  ) {
    const storage = multer.diskStorage({
      destination: uploadDirectory,
      filename: (_req, _file, callback) => callback(null, `.${nanoid()}`),
    });
    this.upload = multer({storage}).single(fieldName);
  }

  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    await this.receiveFile(req, res);
    const file = req.file;
    const hasTextField = Object.prototype.hasOwnProperty.call(req.body ?? {}, this.fieldName);
    if (!file) {
      if (this.options.required === false && !hasTextField) {
        next();
        return;
      }

      throw new HttpError(StatusCodes.BAD_REQUEST, hasTextField ? 'Avatar must be a file' : 'Avatar is required');
    }
    try {
      if (hasTextField) {
        throw new HttpError(StatusCodes.BAD_REQUEST, 'Avatar must be a single file');
      }

      await UploadFileMiddleware.validateImage(file);
    } catch (error) {
      await this.removeFile(file.path);
      throw error;
    }

    if (res.destroyed) {
      await this.removeFile(file.path);
      return;
    }
    res.once('close', () => void this.removeFile(file.path));
    next();
  }

  private receiveFile(req: Request, res: Response): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.upload(req, res, (error?: unknown) => {
        if (error) {
          reject(new HttpError(StatusCodes.BAD_REQUEST, 'Expected one image in a multipart request'));
          return;
        }
        resolve();
      });
    });
  }

  private static async validateImage(file: Express.Multer.File): Promise<void> {
    if (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg') {
      throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Only JPEG and PNG images are supported');
    }

    const {signature, endMarker} = IMAGE_FORMATS[file.mimetype];
    const fileExtension = extension(file.mimetype);
    if (!fileExtension || file.size <= signature.length + endMarker.length) {
      throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Incomplete JPEG or PNG image');
    }
    const header = Buffer.alloc(signature.length);
    const footer = Buffer.alloc(endMarker.length);
    const image = await open(file.path);
    try {
      await image.read(header, 0, header.length, 0);
      await image.read(footer, 0, footer.length, file.size - footer.length);
    } finally {
      await image.close();
    }

    if (!header.equals(signature) || !footer.equals(endMarker)) {
      throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Only JPEG and PNG images are supported');
    }
    file.filename = `${file.filename.slice(1)}.${fileExtension === 'jpeg' ? 'jpg' : fileExtension}`;
  }

  private async removeFile(path: string): Promise<void> {
    try {
      await rm(path, {force: true});
    } catch (error) {
      this.logger.error('Failed to remove unused upload', error instanceof Error ? error : new Error(String(error)));
    }
  }
}

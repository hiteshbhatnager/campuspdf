const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const crypto = require('crypto');
const path = require('path');
const logger = require('../utils/logger');

let cachedClient = null;

const isStorageConfigured = () => {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_BUCKET_NAME &&
      process.env.AWS_REGION
  );
};

const getS3Client = () => {
  if (!isStorageConfigured()) {
    throw Object.assign(
      new Error('Private object storage (AWS S3) is not configured. Please set AWS credentials in environment variables.'),
      { statusCode: 503 }
    );
  }

  if (!cachedClient) {
    const config = {
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    };
    if (process.env.AWS_ENDPOINT) {
      config.endpoint = process.env.AWS_ENDPOINT;
      config.forcePathStyle = process.env.AWS_FORCE_PATH_STYLE === 'true';
    }
    cachedClient = new S3Client(config);
  }

  return cachedClient;
};

const ALLOWED_FOLDERS = new Set(['pdfs', 'previews', 'thumbnails']);

const uploadPrivateObject = async (buffer, originalName, mimeType, folder = 'pdfs') => {
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error('Invalid storage folder');
  }

  const client = getS3Client();
  const ext = path.extname(path.basename(originalName)).toLowerCase() || '.bin';
  const key = `${folder}/${crypto.randomUUID()}${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      ServerSideEncryption: 'AES256',
    })
  );

  return key;
};

const getSignedDownloadUrl = async (storageKey, downloadFilename = 'document.pdf', expiresInSec) => {
  if (!storageKey || storageKey.includes('..')) {
    throw Object.assign(new Error('Invalid storage key'), { statusCode: 400 });
  }

  const client = getS3Client();
  const configuredExpiry = Number(process.env.SIGNED_URL_EXPIRY_SECONDS) || 90;
  // Enforce short-lived signed URLs (60-120 seconds)
  const ttl = Math.min(120, Math.max(60, expiresInSec || configuredExpiry));
  const safeName = downloadFilename.replace(/[^a-zA-Z0-9._-]/g, '_');

  const command = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: storageKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
    ResponseContentType: 'application/pdf',
  });

  const url = await getSignedUrl(client, command, { expiresIn: ttl });
  return { url, expiresIn: ttl };
};

const getSignedPreviewUrl = async (previewKey, expiresInSec = 60) => {
  if (!previewKey || !previewKey.startsWith('previews/') || previewKey.includes('..')) {
    throw Object.assign(new Error('Invalid preview key'), { statusCode: 400 });
  }
  const client = getS3Client();
  const ttl = Math.min(120, Math.max(60, expiresInSec));

  const command = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: previewKey,
    ResponseContentDisposition: 'inline; filename="preview.pdf"',
    ResponseContentType: 'application/pdf',
  });

  const url = await getSignedUrl(client, command, { expiresIn: ttl });
  return { url, expiresIn: ttl };
};

const getObjectStream = async (key) => {
  if (!key || key.includes('..')) {
    throw Object.assign(new Error('Invalid storage key'), { statusCode: 400 });
  }
  const client = getS3Client();
  const response = await client.send(
    new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
    })
  );
  return response;
};

const deletePrivateObject = async (storageKey) => {
  if (!storageKey) return;
  try {
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: storageKey,
      })
    );
  } catch (err) {
    logger.warn('Failed to delete S3 object', { key: storageKey, message: err.message });
  }
};

module.exports = {
  isStorageConfigured,
  uploadPrivateObject,
  getSignedDownloadUrl,
  getSignedPreviewUrl,
  getObjectStream,
  deletePrivateObject,
};


const cloudinary = require('cloudinary').v2;
const crypto = require('crypto');
const { Readable } = require('stream');
const logger = require('../utils/logger');

let configured = false;

const isStorageConfigured = () => {
  if (process.env.CLOUDINARY_URL) return true;
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const ensureConfigured = () => {
  if (!isStorageConfigured()) {
    throw Object.assign(
      new Error(
        'Cloudinary storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      ),
      { statusCode: 503 }
    );
  }

  if (!configured) {
    if (process.env.CLOUDINARY_URL) {
      cloudinary.config({ secure: true });
    } else {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });
    }
    configured = true;
  }
};

const uploadBufferStream = (buffer, options) => {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        const statusCode = error.http_code === 400 || error.http_code === 413 ? 400 : 502;
        return reject(
          Object.assign(new Error(error.message || 'Cloudinary upload failed'), { statusCode })
        );
      }
      resolve(result);
    });
    stream.end(buffer);
  });
};

/**
 * Stores PDFs in Cloudinary strictly as private raw resources (no public URL).
 */
const uploadPrivatePDF = async (buffer, folder = 'campuspdf/pdfs') => {
  const publicId = `${folder}/${crypto.randomUUID()}.pdf`;
  const result = await uploadBufferStream(buffer, {
    resource_type: 'raw',
    type: 'private',
    public_id: publicId,
    overwrite: false,
  });
  return {
    publicId: result.public_id,
    bytes: result.bytes,
  };
};

/**
 * Preserves Cloudinary image upload for PDF cover thumbnails.
 */
const uploadCoverImage = async (buffer) => {
  const result = await uploadBufferStream(buffer, {
    resource_type: 'image',
    type: 'upload',
    folder: 'campuspdf/thumbnails',
    public_id: crypto.randomUUID(),
    overwrite: false,
  });
  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
  };
};

const getCloudinaryPrivateDownloadUrl = (publicId, expiresInSec = 90, attachment = true) => {
  if (!publicId || publicId.includes('..')) {
    throw Object.assign(new Error('Invalid storage key'), { statusCode: 400 });
  }
  ensureConfigured();

  const configuredExpiry = Number(process.env.SIGNED_URL_EXPIRY_SECONDS) || 90;
  const ttl = Math.min(120, Math.max(60, expiresInSec || configuredExpiry));
  const expiresAt = Math.floor(Date.now() / 1000) + ttl;

  // For Cloudinary raw assets, extension is part of public_id; pass empty format string
  const url = cloudinary.utils.private_download_url(publicId, '', {
    resource_type: 'raw',
    type: 'private',
    expires_at: expiresAt,
    attachment,
  });

  return { url, expiresIn: ttl };
};

/**
 * Fetches a private raw PDF from Cloudinary server-side so Cloudinary credentials,
 * signatures, and private public_ids are never exposed to the browser.
 */
const fetchPrivatePDFStream = async (publicId, expiresInSec = 60, attachment = true) => {
  const { url } = getCloudinaryPrivateDownloadUrl(publicId, expiresInSec, attachment);
  const response = await fetch(url);

  if (!response.ok) {
    logger.warn('Cloudinary private PDF fetch failed', {
      status: response.status,
      publicId,
    });
    if (response.status === 401 || response.status === 403) {
      throw Object.assign(
        new Error(
          "Cloudinary denied private PDF delivery. Ensure 'Allow delivery of PDF and ZIP files' is enabled in Cloudinary Security settings."
        ),
        { statusCode: 502 }
      );
    }
    throw Object.assign(new Error('Unable to retrieve PDF file from storage'), {
      statusCode: response.status === 404 ? 404 : 502,
    });
  }

  return {
    stream: Readable.fromWeb(response.body),
    contentLength: response.headers.get('content-length'),
  };
};

const deleteAsset = async (publicId, resourceType = 'raw', deliveryType = 'private') => {
  if (!publicId) return;
  try {
    ensureConfigured();
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: deliveryType,
      invalidate: true,
    });
  } catch (err) {
    logger.warn('Failed to delete Cloudinary asset', {
      publicId,
      resourceType,
      message: err.message,
    });
  }
};

const getSigningSecret = () =>
  process.env.COOKIE_SECRET || process.env.JWT_ACCESS_SECRET || 'dev-stream-secret';

const createSignedStreamToken = ({ scope, resourceId, userId = 'public', expiresInSec = 90 }) => {
  const ttl = Math.min(120, Math.max(60, Number(expiresInSec) || 90));
  const expires = Math.floor(Date.now() / 1000) + ttl;
  const payload = `${scope}:${resourceId}:${userId}:${expires}`;
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('hex');
  return { expires, sig, expiresIn: ttl };
};

const verifySignedStreamToken = ({ scope, resourceId, userId = 'public', expires, sig }) => {
  const expNum = Number(expires);
  if (!expNum || !sig || expNum < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${scope}:${resourceId}:${userId}:${expNum}`;
  const expected = crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('hex');
  const bufA = Buffer.from(String(sig), 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

module.exports = {
  isStorageConfigured,
  uploadPrivatePDF,
  uploadCoverImage,
  getCloudinaryPrivateDownloadUrl,
  fetchPrivatePDFStream,
  deleteAsset,
  createSignedStreamToken,
  verifySignedStreamToken,
};


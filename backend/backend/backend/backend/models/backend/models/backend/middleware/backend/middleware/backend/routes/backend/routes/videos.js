const express = require('express');
const router = express.Router();
const multer = require('multer');
const { S3 } = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

const Video = require('../models/Video');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

const upload = multer({ storage: multer.memoryStorage() });
const s3 = new S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// PUBLIC: list available metadata (no s3Key)
router.get('/', async (req, res) => {
  const videos = await Video.find({}, 'title thumbnailUrl licenseType downloadAllowed createdAt meta');
  res.json(videos);
});

// PUBLIC: get single metadata including whether downloads allowed
router.get('/:id', async (req, res) => {
  const v = await Video.findById(req.params.id).populate('uploader', 'email');
  if (!v) return res.status(404).json({ error: 'Not found' });
  res.json({
    id: v._id,
    title: v.title,
    description: v.description,
    thumbnailUrl: v.thumbnailUrl,
    licenseType: v.licenseType,
    downloadAllowed: v.downloadAllowed,
    uploaderEmail: v.uploader?.email,
    meta: v.meta,
    createdAt: v.createdAt
  });
});

// UPLOAD: authenticated users can upload but downloads remain disabled until admin approves
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  // Enforce uploader declaration
  const { title, description, licenseType } = req.body;
  if (!req.file) return res.status(400).json({ error: 'File required' });
  // write to S3 private
  const key = `videos/${Date.now()}-${uuidv4()}-${req.file.originalname}`;
  await s3.putObject({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
    ACL: 'private'
  }).promise();

  const vid = new Video({
    title: title || req.file.originalname,
    description: description || '',
    uploader: req.user._id,
    s3Key: key,
    licenseType: licenseType || 'unknown',
    downloadAllowed: false
  });
  await vid.save();
  // TODO: send notification to admins (email/webhook)
  res.json({ ok: true, id: vid._id });
});

// ADMIN: approve and enable downloads
router.post('/:id/approve', auth, isAdmin, async (req, res) => {
  const v = await Video.findById(req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found' });
  v.downloadAllowed = true;
  v.reviewedBy = req.user._id;
  await v.save();
  res.json({ ok: true });
});

// DOWNLOAD: returns presigned S3 URL only if downloadAllowed
router.get('/:id/download', auth, async (req, res) => {
  const v = await Video.findById(req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found' });
  if (!v.downloadAllowed) return res.status(403).json({ error: 'Downloads not allowed for this video' });

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: v.s3Key,
    Expires: parseInt(process.env.S3_URL_EXPIRES || '300')
  };
  const url = s3.getSignedUrl('getObject', params);
  // log usage
  console.log(`[DOWNLOAD] user=${req.user._id} video=${v._id} ip=${req.ip} time=${new Date().toISOString()}`);
  res.json({ url });
});

module.exports = router;


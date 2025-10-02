const mongoose = require('mongoose');

const VideoSchema = new mongoose.Schema({
  title: String,
  description: String,
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  s3Key: String, // path in S3
  thumbnailUrl: String,
  licenseType: { type: String, enum: ['owned','licensed','public-domain','creative-commons','unknown'], default: 'unknown' },
  downloadAllowed: { type: Boolean, default: false }, // admin flips this to true after review
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  meta: {} // freeform metadata (duration, tags)
});

module.exports = mongoose.model('Video', VideoSchema);


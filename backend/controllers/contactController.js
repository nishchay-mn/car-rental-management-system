const ContactInquiry = require('../models/ContactInquiry');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, sanitizeString } = require('../utils/validators');

// POST /api/contact
const submitInquiry = asyncHandler(async (req, res) => {
  const name = sanitizeString(req.body.name);
  const email = sanitizeString(req.body.email).toLowerCase();
  const phone = sanitizeString(req.body.phone);
  const subject = sanitizeString(req.body.subject);
  const message = sanitizeString(req.body.message);

  if (!name || !subject || !message) {
    throw new ApiError(400, 'Name, subject, and message are required.');
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  const inquiry = await ContactInquiry.create({
    name,
    email,
    phone,
    subject,
    message,
  });

  res.status(201).json({
    success: true,
    message: 'Your inquiry has been submitted. Our team will respond shortly.',
    inquiry,
  });
});

// GET /api/contact (Admin)
const getAllInquiries = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.inquiryStatus = req.query.status;
  }

  const inquiries = await ContactInquiry.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: inquiries.length,
    inquiries,
  });
});

// PATCH /api/contact/:id (Admin)
const updateInquiryStatus = asyncHandler(async (req, res) => {
  const inquiry = await ContactInquiry.findById(req.params.id);
  if (!inquiry) {
    throw new ApiError(404, 'Inquiry not found.');
  }

  const { inquiryStatus, adminNote } = req.body;
  if (inquiryStatus) {
    if (!['new', 'in_progress', 'resolved'].includes(inquiryStatus)) {
      throw new ApiError(400, 'Invalid inquiry status.');
    }
    inquiry.inquiryStatus = inquiryStatus;
  }
  if (adminNote !== undefined) {
    inquiry.adminNote = sanitizeString(adminNote);
  }

  await inquiry.save();

  res.status(200).json({
    success: true,
    message: 'Inquiry updated successfully.',
    inquiry,
  });
});

// DELETE /api/contact/:id (Admin)
const deleteInquiry = asyncHandler(async (req, res) => {
  const inquiry = await ContactInquiry.findById(req.params.id);
  if (!inquiry) {
    throw new ApiError(404, 'Inquiry not found.');
  }
  await inquiry.deleteOne();
  res.status(200).json({
    success: true,
    message: 'Inquiry deleted.',
  });
});

module.exports = {
  submitInquiry,
  getAllInquiries,
  updateInquiryStatus,
  deleteInquiry,
};

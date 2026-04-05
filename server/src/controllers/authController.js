import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/userModel.js";
import { signToken } from "../utils/jwt.js";
import { sendAuthEmail as sendEmail } from "../utils/mailer.js";

// LOGIN
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      res.status(401);
      throw new Error("Invalid email address or password. Please try again.");
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401);
      throw new Error("Invalid email address or password. Please try again.");
    }

    const token = signToken({ id: user._id, role: user.role });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ME
export const me = async (req, res) => {
  res.json({ user: req.user });
};

// CHANGE PASSWORD (logged-in user)
export const changeMyPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id);
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      res.status(400);
      throw new Error("Your current password is incorrect. Please try again.");
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "Your SEP System Password Was Reset",
      html: `
        <p>Hello ${user.fullName},</p>
        <p>Your SEP System password was reset.</p>
        <p><b>Username:</b> ${user.username}</p>
        <p><b>New Password:</b> ${newPassword}</p>
        <p>Login here: <a href="${process.env.APP_URL}">${process.env.APP_URL}</a></p>
        <p><i>If you did not make this change, please contact the admin immediately.</i></p>
      `,
    });

    res.json({ message: "Password updated" });
  } catch (err) {
    next(err);
  }
};

// FORGOT PASSWORD (email verification)
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    // security: do not reveal whether email exists
    if (!user || !user.isActive) {
      return res.json({ message: "If the email exists, a reset link was sent." });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save();

    const resetLink = `${process.env.APP_URL}/reset-password?token=${rawToken}&email=${encodeURIComponent(
      user.email
    )}`;

    await sendEmail({
      to: user.email,
      subject: "Reset your password",
      html: `
        <p>Hello ${user.fullName},</p>
        <p>Click this link to reset your password (valid for 15 minutes):</p>
        <p><a href="${resetLink}">${resetLink}</a></p>
        <p>If you did not request this, ignore this email.</p>
      `,
    });

    res.json({ message: "If the email exists, a reset link was sent." });
  } catch (err) {
    next(err);
  }
};

// RESET PASSWORD (using token from email)
export const resetPassword = async (req, res, next) => {
  try {
    const { email, token, newPassword } = req.body;

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      email,
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      res.status(400);
      throw new Error("This password reset link is invalid or has expired.");
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);

    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    next(err);
  }
};

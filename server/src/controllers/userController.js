// src/controllers/userController.js
import bcrypt from "bcryptjs";
import User from "../models/userModel.js";
import { generateUniqueUsername } from "../utils/username.js";

// NEW: to check if Teacher/Parent is linked to any student before deleting
import Student from "../models/studentModel.js";

// NEW: send credentials emails
import { sendAuthEmail as sendEmail } from "../utils/mailer.js";

export const listUsers = async (req, res, next) => {
  try {
    const { q, role, isActive, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive === (isActive === "true");
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (q) {
      filter.$or = [
        { fullName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      User.find(filter)
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.json({
      items,
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) {
      res.status(404);
      throw new Error("We couldn't find that user.");
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role, phone } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      res.status(409);
      throw new Error("An account with this email address already exists.");
    }

    // username auto-generated
    const username = await generateUniqueUsername(role);

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      fullName,
      email,
      passwordHash,
      role,
      phone: phone || "",
    });

    // NEW: Send login credentials to the user's email
    // Note: In real apps you'd send a reset link, but for your project requirement we email temp password.
    await sendEmail({
      to: user.email,
      subject: "Your SEP System Login Credentials",
      html: `
        <p>Hello ${user.fullName},</p>
        <p>Your account has been created in the SEP System.</p>
        <p><b>Role:</b> ${user.role}</p>
        <p><b>Username:</b> ${user.username}</p>
        <p><b>Email:</b> ${user.email}</p>
        <p><b>Temporary Password:</b> ${password}</p>
        <p>Login here: <a href="${process.env.APP_URL}">${process.env.APP_URL}</a></p>
        <p><i>After login, please change your password.</i></p>
      `,
    });

    res.status(201).json({
      id: user._id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { fullName, role, phone, isActive } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("We couldn't find that user.");
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (role !== undefined) user.role = role;
    if (phone !== undefined) user.phone = phone;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    res.json({
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("We couldn't find that user.");
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    // NEW: Email the reset password to the user (admin reset)
    await sendEmail({
      to: user.email,
      subject: "Your SEP System Password Was Reset",
      html: `
        <p>Hello ${user.fullName},</p>
        <p>Your SEP System password was reset by the admin.</p>
        <p><b>Username:</b> ${user.username}</p>
        <p><b>New Password:</b> ${newPassword}</p>
        <p>Login here: <a href="${process.env.APP_URL}">${process.env.APP_URL}</a></p>
        <p><i>Please change your password after login.</i></p>
      `,
    });

    res.json({ message: "Password updated" });
  } catch (err) {
    next(err);
  }
};

// NEW: DELETE USER (Admin only via routes middleware)
export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("We couldn't find that user.");
    }

    // Safety: do not allow deleting ADMIN accounts
    if (user.role === "ADMIN") {
      res.status(400);
      throw new Error("Admin accounts cannot be deleted.");
    }

    // Prevent deleting Teacher/Parent if linked to any student
    const linked = await Student.findOne({
      $or: [
        { assignedTeacher: user._id },
        { "parentInfo.parentUser": user._id },
      ],
    });

    if (linked) {
      res.status(400);
      throw new Error(
        `This ${user.role} account cannot be deleted because it is linked to at least one student.`
      );
    }

    await user.deleteOne();
    res.json({ message: `${user.role} deleted ` });
  } catch (err) {
    next(err);
  }
};

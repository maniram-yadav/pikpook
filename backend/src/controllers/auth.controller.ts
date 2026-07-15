import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { authService } from '../services/auth.service';

const register = asyncHandler(async (req: Request, res: Response) => {
  const { user } = await authService.register(req.body);
  res.status(201).json({ success: true, data: { user } });
});

const login = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.login(req.body);
  res.status(200).json({ success: true, data });
});

const refresh = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.refreshTokens(req.body.refreshToken);
  res.status(200).json({ success: true, data });
});

const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logout(req.user!.id);
  res.status(200).json({ success: true, data: { message: 'Logged out' } });
});

const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.forgotPassword(req.body.email);
  res.status(200).json({ success: true, data });
});

const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
  res.status(200).json({ success: true, data });
});

const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.verifyEmail(req.body.email, req.body.otp);
  res.status(200).json({ success: true, data });
});

const resendVerificationOtp = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.resendVerificationOtp(req.body.email);
  res.status(200).json({ success: true, data });
});

const getMe = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.getProfile(req.user!.id);
  res.status(200).json({ success: true, data });
});

export {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationOtp,
  getMe,
};

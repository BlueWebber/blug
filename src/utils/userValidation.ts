import Joi from "joi";

// Field rules shared by registration and the admin setup script.
export const usernameRule = Joi.string().min(8).alphanum().max(30);
export const passwordRule = Joi.string().min(8).max(128);
export const emailRule = Joi.string()
  .email({ minDomainSegments: 2 })
  .min(6)
  .max(254);

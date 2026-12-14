import { body, validationResult } from 'express-validator';
import { getStorageClient } from '../Database/health/db-health.service.js';
import { updatePgAccountName } from '../Database/repositories/pg.repositories.js';
import { CaptainModel } from '../Models/captain.model.js';
import { userModel } from '../Models/user.model.js';
import { AppError } from '../utils/AppError.js';

export const profileNameValidators = [
  body('fullname.firstname')
    .isString().bail().trim().isLength({ min: 3, max: 120 })
    .withMessage('First name must be between 3 and 120 characters.'),
  body('fullname.lastname')
    .optional().isString().bail().trim()
    .custom((name) => name === '' || (name.length >= 3 && name.length <= 120))
    .withMessage('Last name must be between 3 and 120 characters when provided.'),
];

export const updateProfileName = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ status: 'error', errors: errors.array() });
  }

  try {
    const { firstname, lastname } = req.body.fullname;
    const account = req.user ?? req.captain;
    let profile;
    if (getStorageClient() === 'postgres') {
      profile = await updatePgAccountName(account.userId, firstname, lastname);
    } else {
      const model = req.authRole === 'captain' ? CaptainModel : userModel;
      const changes = { $set: { 'fullname.firstname': firstname } };
      if (lastname === '') changes.$unset = { 'fullname.lastname': 1 };
      else if (lastname !== undefined) changes.$set['fullname.lastname'] = lastname;
      profile = await model.findOneAndUpdate(
        { _id: account._id, accountStatus: { $nin: ['suspended', 'deleted'] } },
        changes,
        { new: true, runValidators: true, projection: 'fullname' }
      ).lean();
    }

    if (!profile) {
      return next(new AppError(401, 'Account is no longer active.', 'ACCOUNT_NOT_FOUND'));
    }
    return res.json({ fullname: profile.fullname });
  } catch (error) {
    return next(error);
  }
};

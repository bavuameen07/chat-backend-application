export const sendSuccess = (res, { statusCode = 200, message = 'OK', data = undefined, meta = undefined }) => {
  const payload = {
    success: true,
    message,
  };

  if (data !== undefined) payload.data = data;
  if (meta !== undefined) payload.meta = meta;

  return res.status(statusCode).json(payload);
};

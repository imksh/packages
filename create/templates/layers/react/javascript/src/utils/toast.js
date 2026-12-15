import hotToast from "react-hot-toast";
const formatMessage = (title, message) =>
  message ? `${title}: ${message}` : title;
export const toast = {
  success: (title, message) => hotToast.success(formatMessage(title, message)),
  error: (title, message) => hotToast.error(formatMessage(title, message)),
  info: (title, message) => hotToast(formatMessage(title, message)),
};

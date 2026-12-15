import hotToast from "react-hot-toast";

const formatMessage = (title: string, message?: string) =>
  message ? `${title}: ${message}` : title;

export const toast = {
  success: (title: string, message?: string) =>
    hotToast.success(formatMessage(title, message)),

  error: (title: string, message?: string) =>
    hotToast.error(formatMessage(title, message)),

  info: (title: string, message?: string) =>
    hotToast(formatMessage(title, message)),
};

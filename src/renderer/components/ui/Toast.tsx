import React from "react";
import { useToast } from "./toast-store";

export const ToastHost: React.FC = () => {
  const message = useToast((s) => s.message);
  return message ? <div className="toast" role="status">{message}</div> : null;
};

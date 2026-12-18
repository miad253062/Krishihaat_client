"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function ToastHost() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={4000}
      newestOnTop
      hideProgressBar
      theme="light"
      style={{ top: "4.75rem" }}
      toastStyle={{
        borderRadius: "0.75rem",
        border: "1px solid #dcfce7",
        backgroundColor: "#ffffff",
        color: "#18181b",
        fontWeight: 500,
        boxShadow:
          "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
      }}
    />
  );
}

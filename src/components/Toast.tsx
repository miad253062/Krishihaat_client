"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// react-toastify host: mounted once in the root layout so toasts survive
// router.push() navigation. Show messages from any client code with
// `toast.success("...")` (import { toast } from "react-toastify").
export default function ToastHost() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={4000}
      newestOnTop
      hideProgressBar
      theme="light"
      // Push below the sticky navbar (z-50); toastify's default top is 1em.
      // Its z-index default (9999) already sits above the navbar.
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

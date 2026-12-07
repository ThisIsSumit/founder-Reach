"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorState
      title="This page couldn't load"
      message={
        process.env.NODE_ENV === "development"
          ? error.message
          : "Something went wrong while loading your data. Please try again."
      }
      onRetry={reset}
    />
  );
}

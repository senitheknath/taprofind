import React, { useState } from "react";

interface LoginFormProps {
  submitting: boolean;
  onSubmit: (username: string, password: string) => void;
}

export function useLoginForm({ submitting, onSubmit }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    onSubmit(username, password);
  };

  return { username, setUsername, password, setPassword, handleSubmit };
}

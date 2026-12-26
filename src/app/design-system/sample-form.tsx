"use client";
import { useState } from "react";
import { Button, TextField } from "@/components/ui/controls";
export function SampleForm() {
  const [valid, setValid] = useState(false);
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setValid(true);
      }}
      onReset={() => setValid(false)}
      onChange={() => setValid(false)}
    >
      <TextField
        label="Nama desain"
        defaultValue="Jaket denim"
        required
        pattern=".*[^ ].*"
        maxLength={60}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Cek isian</Button>
        <Button variant="secondary" type="reset">
          Pulihkan
        </Button>
        <Button disabled>Simpan</Button>
      </div>
      <p role="status" className="text-success">
        {valid ? "Nama desain valid." : ""}
      </p>
    </form>
  );
}

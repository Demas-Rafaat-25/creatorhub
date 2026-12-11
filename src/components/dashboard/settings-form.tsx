"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function SettingsForm({ defaultDisplayName }: { defaultDisplayName: string }) {
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [bio, setBio] = useState("");
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  return (
    <form
      className="max-w-lg space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        // Demo only: nothing is persisted in this lab
        setSavedMessage("Saved locally (demo, not persisted).");
      }}
    >
      <div>
        <label htmlFor="displayName" className="block text-sm font-medium">
          Display name
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            setSavedMessage(null);
          }}
          className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="bio" className="block text-sm font-medium">
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={4}
          value={bio}
          onChange={(e) => {
            setBio(e.target.value);
            setSavedMessage(null);
          }}
          className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit">Save changes</Button>
        {savedMessage && (
          <p className="text-sm text-muted-foreground" role="status">
            {savedMessage}
          </p>
        )}
      </div>
    </form>
  );
}

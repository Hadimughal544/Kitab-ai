"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/auth-client";

const schema = z.object({ name: z.string().trim().min(2, "Enter your name.").max(80) });

export function NameForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name } });

  async function onSubmit(values: z.infer<typeof schema>) {
    const { error } = await authClient.updateUser({ name: values.name });
    if (error) return toast.error(error.message ?? "Couldn't update your name.");
    toast.success("Name updated.");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input {...field} id="profile-name" autoComplete="name" aria-invalid={fieldState.invalid} className="h-10" />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Field>
          <FieldLabel htmlFor="profile-email">Email</FieldLabel>
          <Input id="profile-email" value={email} readOnly disabled className="h-10" />
          <FieldDescription>Your email can&apos;t be changed.</FieldDescription>
        </Field>
        <div>
          <Button type="submit" className="h-9" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
            Save name
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

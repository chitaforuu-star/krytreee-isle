"use client";

import { FormEvent, useState } from "react";

type OrderFormProps = {
  productName: string;
  price: string;
};

export function OrderForm({ productName, price }: OrderFormProps) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle",
  );
  const endpoint = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT;
  const isConfigured = Boolean(endpoint);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!endpoint) {
      setStatus("error");
      return;
    }

    setStatus("submitting");
    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      setStatus(response.ok ? "success" : "error");
      if (response.ok) {
        event.currentTarget.reset();
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-6">
        <h1 className="text-3xl font-semibold">Thank you.</h1>
        <p className="mt-4 text-base leading-7 text-stone-600">
          I&apos;ll confirm shipping fee and payment details by email or
          WhatsApp.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[8px] border border-stone-200 bg-[#faf9f4] p-5 sm:p-6"
    >
      <div className="grid gap-5">
        <label className="grid gap-2 text-sm font-semibold">
          Product Name
          <input
            name="Product Name"
            defaultValue={productName}
            readOnly
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold">
          Price
          <input
            name="Price"
            defaultValue={price}
            readOnly
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-700"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold">
            Customer Name
            <input
              name="Customer Name"
              required
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Email
            <input
              name="Email"
              type="email"
              required
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="grid gap-2 text-sm font-semibold">
            Country
            <input
              name="Country"
              required
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Postal Code
            <input
              name="Postal Code"
              required
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Quantity
            <input
              name="Quantity"
              type="number"
              min="1"
              defaultValue="1"
              required
              className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
            />
          </label>
        </div>

        <label className="grid gap-2 text-sm font-semibold">
          Message
          <textarea
            name="Message"
            rows={5}
            className="rounded-[8px] border border-stone-300 bg-[#fcfbf7] px-4 py-3 font-normal text-stone-900"
          />
        </label>

        <button
          type="submit"
          disabled={status === "submitting" || !isConfigured}
          className="rounded-[8px] bg-stone-950 px-6 py-4 text-sm font-semibold text-white disabled:bg-stone-400"
        >
          {status === "submitting" ? "Submitting..." : "Submit Order Request"}
        </button>

        {!isConfigured ? (
          <p className="text-sm leading-6 text-stone-600">
            Order form is not configured yet.
          </p>
        ) : null}

        {status === "error" && isConfigured ? (
          <p className="text-sm leading-6 text-stone-600">
            The order request could not be sent. Please try again.
          </p>
        ) : null}
      </div>
    </form>
  );
}

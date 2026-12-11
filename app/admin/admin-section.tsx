import Link from "next/link";
import type { ReactNode } from "react";
export default function AdminSection({title,description,children}:{title:string;description:string;children:ReactNode}) {
 return <main className="mx-auto min-h-[calc(100vh-68px)] max-w-7xl px-4 py-7 pb-16 sm:px-6"><div className="mb-6"><Link href="/admin" className="text-xs font-bold uppercase tracking-wider text-[#9a6847]">← Admin dashboard</Link><h1 className="mt-3 text-3xl font-black">{title}</h1><p className="mt-2 max-w-3xl text-sm text-[#765b49]">{description}</p></div>{children}</main>;
}
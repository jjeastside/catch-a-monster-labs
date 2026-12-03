"use client";

import Image from "next/image";
import Link from "next/link";

import { assetPath } from "../lib/asset-path";
import { ContactTrigger } from "./contact-trigger";
import { latestVersion } from "../data/changelog-releases";

const exploreLinks = [
    { label: "Home", href: "/" },
    { label: "Calculator", href: "/calculator" },
    { label: "Monster Compare", href: "/compare" },
    { label: "Team Builder", href: "/team" },
    { label: "Monster Database", href: "/monster-database" },
    { label: "Index Tracker", href: "/index-tracker" },
    { label: "Pet Hatch", href: "/pet-hatch" },
    { label: "Patch Notes", href: "/updates" },
    { label: "Changelog", href: "/changelog" },
    { label: "About", href: "/about" },
    { label: "Privacy Policy", href: "/privacy" },
];

const creatorGitHubUrl = "https://github.com/jjeastside";
const discordUrl = process.env.NEXT_PUBLIC_DISCORD_URL?.trim();

function SocialIcon({ platform }: { platform: "discord" | "github" }) {
    return (
        <Image
            src={assetPath(platform === "discord" ? "/branding/discord-icon.svg" : "/branding/github-icon.webp")}
            width={16}
            height={16}
            alt=""
            unoptimized
            className={`size-4 shrink-0 object-contain${platform === "github" ? " brightness-0 invert" : ""}`}
        />
    );
}

const projectLinks = [
    { label: "Suggest a Feature", feedbackCategory: "feature" },
    { label: "Report an Issue", feedbackCategory: "bug" },
    { label: "Send Feedback", feedbackCategory: "general" },
    { label: "Contact / Concerns", contact: true },
    { label: "View on GitHub", href: `${creatorGitHubUrl}/catch-a-monster-labs`, icon: "github" },
    { label: "Discord · @jjeastside", href: discordUrl, icon: "discord" },
] as const;

type FooterLinkProps = {
    label: string;
    href?: string;
    feedbackCategory?: "feature" | "bug" | "general";
    contact?: boolean;
    icon?: "discord" | "github";
};

function FooterLink({ label, href, feedbackCategory, contact, icon }: FooterLinkProps) {
    const content = (
        <>
            {icon && <SocialIcon platform={icon} />}
            <span>{label}</span>
            {(href || feedbackCategory || contact) && <span
                aria-hidden="true"
                className="translate-x-0 text-[#7182ff] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
            >
                →
            </span>}
        </>
    );
    const className =
        "group inline-flex items-center gap-1.5 text-left text-sm text-[#8f99aa] transition hover:text-[#7182ff] focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7182ff]/60";

    return (
        <li>
            {feedbackCategory ? (
                <button
                    type="button"
                    className={className}
                    onClick={() =>
                        window.dispatchEvent(
                            new CustomEvent("cam-lab:open-feedback", {
                                detail: { category: feedbackCategory },
                            }),
                        )
                    }
                >
                    {content}
                </button>
            ) : contact ? (
                <ContactTrigger className={className}>{content}</ContactTrigger>
            ) : href ? (
                <Link href={href} prefetch={false} className={className}>
                    {content}
                </Link>
            ) : (
                <span className="inline-flex items-center gap-1.5 text-sm text-[#8f99aa]">{content}</span>
            )}
        </li>
    );
}

export function SiteFooter() {
    return (
        <footer className="relative overflow-hidden border-t border-[#17345b] bg-[#050d1b]">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7182ff]/70 to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-28 -top-36 size-72 rounded-full bg-[#7182ff]/[0.055] blur-3xl"
            />

            <div className="relative mx-auto w-full max-w-[1240px] px-5 py-8">
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(9rem,.7fr))]">
                    <div className="max-w-xl">
                        <div className="flex items-center gap-3">
                            <span className="grid size-12 place-items-center">
                                <Image
                                    src={assetPath("/branding/cam-lab-logo.png")}
                                    width={128}
                                    height={128}
                                    alt="Cam Lab logo"
                                    unoptimized
                                    className="h-full w-full object-contain"
                                />
                            </span>
                            <div>
                                <p className="text-xl font-black tracking-tight text-[#f6f8fc]">
                                    Cam Lab
                                </p>
                                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#69768a]">
                                    Roblox fan-made companion
                                </p>
                            </div>
                        </div>

                        <p className="mt-3 max-w-xs text-sm leading-5 text-[#8f99aa]">
                            The ultimate companion for Catch a Monster on Roblox.
                        </p>

                    </div>

                    <nav aria-label="Explore Cam Lab">
                        <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7182ff]">
                            Site
                        </h2>
                        <ul className="mt-4 space-y-2.5">
                            {exploreLinks.map((link) => (
                                <FooterLink key={link.label} {...link}/>
                            ))}
                        </ul>
                    </nav>

                    <nav aria-label="Cam Lab project links">
                        <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7182ff]">
                            Community
                        </h2>
                        <ul className="mt-4 space-y-2.5">
                            {projectLinks.map((link) => (
                                <FooterLink key={link.label} {...link}/>
                            ))}
                        </ul>
                    </nav>

                    <div>
                        <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7182ff]">
                            Project
                        </h2>
                         <div className="mt-4 inline-flex rounded-lg border border-[#7046c8] bg-[#130c2c] px-6 py-2 text-sm font-bold text-[#a982ff]">
                            {latestVersion}
                        </div>
                        <p className="mt-4 text-sm text-[#8f99aa]">Created by</p>
                        <a
                            href={creatorGitHubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#52aaff] transition hover:text-[#8dc8ff]"
                        >
                            <SocialIcon platform="github" />
                            @jjeastside
                        </a>
                    </div>
                </div>

                <div className="mt-8 flex flex-col gap-3 border-t border-[#252c39] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-5xl text-xs leading-5 text-[#69768a]">
                        Cam Lab is an independent fan-made companion site. It is not affiliated with, endorsed by, or sponsored by Roblox Corporation or LDS II. All trademarks are property of their respective owners.
                    </p>
                    <a
                        href="https://catchamonsterhub.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-xs font-bold text-[#52aaff] transition hover:text-[#8dc8ff] focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7182ff]/60"
                    >
                        Partners with CAM Hub ↗
                    </a>
                </div>
            </div>
        </footer>
    );
}

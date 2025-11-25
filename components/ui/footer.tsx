"use client"

import { ThemeSelector } from "@/components/theme-selector"
import { Toggle } from "@/components/ui/toggle"
import { Button } from "@/components/ui/button"
import { ModeToggle } from "@/components/ui/mode-toggle"
import Link from "next/link"
import { ChevronRight, Github, Linkedin, Twitter } from "lucide-react"

export function Footer() {
    return (
        <footer className="border-t border-border bg-background">
            <div className="mx-auto max-w-7xl px-6 py-12 lg:px-12">
                {/* Main Footer Content */}
                <div className="grid grid-cols-1 gap-12 md:grid-cols-4 lg:gap-8">
                    {/* Brand Section */}
                    <div className="flex flex-col gap-4">
                        <h3 className="font-bold text-lg">Quant Finance</h3>
                        <p className="text-sm text-muted-foreground">
                            Advanced algorithmic trading platform for quantitative finance.
                        </p>
                        <div className="flex gap-2">
                            <Toggle size="sm" aria-label="GitHub">
                                <Github className="size-4" />
                            </Toggle>
                            <Toggle size="sm" aria-label="LinkedIn">
                                <Linkedin className="size-4" />
                            </Toggle>
                            <Toggle size="sm" aria-label="Twitter">
                                <Twitter className="size-4" />
                            </Toggle>
                        </div>
                    </div>

                    {/* Product Links */}
                    <div className="flex flex-col gap-4">
                        <h4 className="font-semibold">Product</h4>
                        <nav className="flex flex-col gap-2">
                            <Link href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Features
                            </Link>
                            <Link href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Pricing
                            </Link>
                            <Link href="#documentation" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Documentation
                            </Link>
                            <Link href="#api" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                API Reference
                            </Link>
                        </nav>
                    </div>

                    {/* Company Links */}
                    <div className="flex flex-col gap-4">
                        <h4 className="font-semibold">Company</h4>
                        <nav className="flex flex-col gap-2">
                            <Link href="#about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                About
                            </Link>
                            <Link href="#blog" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Blog
                            </Link>
                            <Link href="#careers" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Careers
                            </Link>
                            <Link href="#contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Contact
                            </Link>
                        </nav>
                    </div>

                    {/* Preferences */}
                    <div className="flex flex-col gap-4">
                        <h4 className="font-semibold">Preferences</h4>
                        <div className="flex items-center gap-2">
                            <ThemeSelector />
                            <ModeToggle />
                        </div>
                        <Button asChild variant="ghost" className="justify-start">
                            <Link href="#get-started">
                                <span>Get Started</span>
                                <ChevronRight className="ml-2 size-4" />
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Divider */}
                <div className="my-8 border-t border-border" />

                {/* Bottom Section */}
                <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                    <p className="text-sm text-muted-foreground">
                        © 2025 Advanced Quantitative Finance Platform. All rights reserved.
                    </p>
                    <div className="flex gap-4">
                        <Link href="#privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                            Privacy Policy
                        </Link>
                        <Link href="#terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                            Terms of Service
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    )
}
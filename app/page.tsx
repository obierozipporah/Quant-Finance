"use client";
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { HeroHeader } from "@/components/header"
import { Footer } from "@/components/ui/footer"
import { InfiniteSlider } from '@/components/motion-primitives/infinite-slider'
import { ProgressiveBlur } from '@/components/motion-primitives/progressive-blur'
import { ChevronRight } from 'lucide-react'

export default function HeroSection() {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'))
    }

    checkDarkMode()

    const observer = new MutationObserver(checkDarkMode)
    observer.observe(document.documentElement, { attributes: true })

    return () => observer.disconnect()
  }, [])
  //first vid is dark mode //second vid is light mode
  const videoSrc = isDark
    ? "https://www.pexels.com/download/video/3163534/"
    : "https://www.pexels.com/download/video/3141210/"

  return (
    <>
      <HeroHeader />
      <main className="overflow-x-hidden">
        <section>
          <div className="py-24 md:pb-32 lg:pb-36 lg:pt-72">
            <div className="relative mx-auto flex max-w-7xl flex-col px-6 lg:block lg:px-12">
              <div className="mx-auto max-w-lg text-center lg:ml-0 lg:max-w-full lg:text-left">
                <h1 className="mt-8 max-w-2xl text-balance text-5xl md:text-6xl lg:mt-16 xl:text-7xl font-sans font-bold tracking-tight">
                  Advanced Quantitative Finance Platform
                </h1>
                <p className="mt-8 max-w-2xl text-balance text-lg">
                  Harness the power of algorithms and real-time market data
                  to make informed investment decisions with precision and speed.
                </p>

                <div className="mt-12 flex flex-col items-center justify-center gap-2 sm:flex-row lg:justify-start">
                  <Button
                    asChild
                    size="lg"
                    className="h-12 rounded-full pl-5 pr-3 text-base">
                    <Link href="#get-started">
                      <span className="text-nowrap">Start Trading</span>
                      <ChevronRight className="ml-1" />
                    </Link>
                  </Button>
                  <Button
                    key={2}
                    asChild
                    size="lg"
                    variant="ghost"
                    className="h-12 rounded-full px-5 text-base hover:bg-zinc-950/5 dark:hover:bg-white/5">
                    <Link href="#demo">
                      <span className="text-nowrap">Project Overview</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
            <div className="aspect-2/3 absolute inset-1 -z-10 overflow-hidden rounded-3xl border border-black/10 lg:aspect-video lg:rounded-[3rem] dark:border-white/5">
              <video
                key={videoSrc}
                autoPlay
                loop
                muted
                className="size-full object-cover opacity-50 invert dark:opacity-35 dark:invert-0 dark:lg:opacity-75"
                src={videoSrc}>
              </video>
            </div>
          </div>
        </section>
        <section className="bg-background pb-2">
          <div className="group relative m-auto max-w-7xl px-6">
            <div className="flex flex-col items-center md:flex-row">
              <div className="md:max-w-44 md:border-r md:pr-6">
                <p className="text-end text-sm">Trusted by leading firms</p>
              </div>
              <div className="relative py-6 md:w-[calc(100%-11rem)]">
                <InfiniteSlider
                  speedOnHover={20}
                  speed={40}
                  gap={112}>

                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=100&id=CIAZz2CYc6Kc&format=png&color=000000"
                      alt="Tailwind css Logo"
                      height="20"
                      width="auto"
                    />
                  </div>

                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://i18nexus.com/_next/static/media/nextjs.e54be70c.svg"
                      alt="Next.js Logo"
                      height="16"
                      width="auto"
                    />
                  </div>
                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=48&id=sH0rW2TvYdr9&format=png"
                      alt="supabase Logo"
                      height="27"
                      width="auto"
                    />
                  </div>
                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=100&id=asWSSTBrDlTW&format=png&color=000000"
                      alt="react"
                      height="20"
                      width="auto"
                    />
                  </div>
                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=100&id=hGdCwhSHUe6L&format=png&color=000000"
                      alt="python Logo"
                      height="20"
                      width="auto"
                    />
                  </div>
                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=100&id=IhWBOFHtv6vx&format=png&color=000000"
                      alt="CRYPTO Logo"
                      height="28"
                      width="auto"
                    />
                  </div>
                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://assets.streamlinehq.com/image/private/w_300,h_300,ar_1/f_auto/v1/icons/logos/tradingview-ax7sxe5lm8knfaxwcaldi.png/tradingview-nct7p51k07roxa6picopf.png?_a=DATAg1AAZAA0"
                      alt="trading view Logo"
                      height="28"
                      width="auto"
                    />
                  </div>

                  <div className="flex">
                    <img
                      className="mx-auto h-16 w-fit dark:invert"
                      src="https://img.icons8.com/?size=100&id=wTGOUBABsbPJ&format=png&color=000000"
                      alt="REST API Logo"
                      height="24"
                      width="auto"
                    />
                  </div>

                  <div className="w-2"></div>
                </InfiniteSlider>

                <div className="bg-linear-to-r from-background absolute inset-y-0 left-0 w-20"></div>
                <div className="bg-linear-to-l from-background absolute inset-y-0 right-0 w-20"></div>
                <ProgressiveBlur
                  className="pointer-events-none absolute left-0 top-0 h-full w-20"
                  direction="left"
                  blurIntensity={1}
                />
                <ProgressiveBlur
                  className="pointer-events-none absolute right-0 top-0 h-full w-20"
                  direction="right"
                  blurIntensity={1}
                />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
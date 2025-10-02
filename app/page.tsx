"use client";
import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Shield,
  Users,
  
  Clock,
  DollarSign,
  FileText,
  BarChart3,

  Zap,
  Globe,
  Lock,
  Smartphone,

  CreditCard,

  AlertTriangle,
  Target,
  Award,
  

  
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { TextEffect } from "@/components/ui/text-effect";
import { AnimatedGroup } from "@/components/ui/animated-group";
import { HeroHeader } from "@/components/header";
import { Logo } from '@/components/logo'
import { toast } from "sonner";
import backgroundImage from '@/public/nel4.jpeg'; // Add this import

// Define color variables for easy maintenance
const colors = {
  primary: "bg-[#008080] text-white dark:bg-[#008080] dark:text-white",
  primaryHover: "hover:bg-[#006666] dark:hover:bg-[#009999]",
  secondary: "bg-[#FFD51E] text-black dark:bg-[#FFD51E] dark:text-black",
  secondaryHover: "hover:bg-[#E6C000] dark:hover:bg-[#FFE55C]",
  dark: "bg-black text-white dark:bg-white dark:text-black",
  light: "bg-white text-black dark:bg-black dark:text-white"
};

const transitionVariants = {
  item: {
    hidden: {
      opacity: 0,
      filter: "blur(12px)",
      y: 12,
    },
    visible: {
      opacity: 1,
      filter: "blur(0px)",
      y: 0,
      transition: {
        bounce: 0.3,
        duration: 1.5,
      },
    },
  },
};

// Features Section Component
const FeaturesSection = () => {
  const features = [
    {
      icon: <Users className="h-6 w-6" />,
      title: "Employee Portal",
      description: "Self-service portal for profile management, leave requests, and document access.",
      color: "bg-[#008080]"
    },
    {
      icon: <DollarSign className="h-6 w-6" />,
      title: "Automated Payroll",
      description: "Streamlined payroll processing with automated calculations and tax compliance.",
      color: "bg-[#FFD51E]"
    },
    {
      icon: <Shield className="h-6 w-6" color="red" />,
      title: "Performance Management",
      description: "Advanced performance tracking and employee development tools for better workforce planning.",
      color: "bg-black dark:bg-white"
    },
    {
      icon: <BarChart3 className="h-6 w-6" />,
      title: "Analytics & Reporting",
      description: "Comprehensive reports and real-time analytics for HR metrics and insights.",
      color: "bg-[#008080]"
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: "Time Tracking",
      description: "Real-time attendance monitoring with automated reminders and scheduling.",
      color: "bg-[#FFD51E]"
    },
    {
      icon: <FileText className="h-6 w-6" color="green" />,
      title: "Compliance Management",
      description: "Ensure regulatory compliance with automated audit trails and reporting.",
      color: "bg-black dark:bg-white"
    }
  ];

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-[#008080]/10 dark:from-gray-900 dark:to-[#008080]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-16">
          <Badge className={`mb-4 ${colors.secondary} dark:${colors.secondary}`}>
            Platform Features
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Everything you need to manage human resources efficiently
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Our comprehensive HR management system provides all the tools you need to streamline operations and enhance employee experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardHeader>
                <div className={`w-12 h-12 ${feature.color} rounded-lg flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                <CardTitle className="text-xl font-semibold">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};



  

// CTA Section Component
const CTASection = () => {
  const handleCTAClick = (action: string) => {
    toast.success(`You clicked on ${action}`);
  };

  return (
    <section className={`py-16 md:py-24 ${colors.primary} relative overflow-hidden`}>
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      ></div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative z-10">
        <h2 className="text-3xl md:text-5xl font-bold mb-6">
          Ready to Transform Your HR Management?
        </h2>
        <p className="text-xl mb-8 text-[#FFD51E]">
          Join thousands of organizations using StepUp HRM to streamline their operations and enhance employee experience.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            onClick={() => handleCTAClick('Get Demo')}
            className="rounded-lg bg-white text-[#008080] px-6 py-3 font-semibold shadow"
          >
            Get Demo
          </Button>
          <Button
            onClick={() => handleCTAClick('Contact Sales')}
            className="rounded-lg bg-transparent border border-white text-white px-6 py-3 font-semibold"
          >
            Contact Sales
          </Button>
        </div>
      </div>
    </section>
  );
};

// Enhanced Footer Component
const Footer = () => {
  const footerSections = [
    {
      title: "Recruitment",
      icon: <Users className="h-5 w-5" />,
      items: [
        "Applicant Tracking",
        "Job Posting",
        "Candidate Screening",
        "Interview Scheduling",
      ],
    },
    {
      title: "Employee Portal",
      icon: <Users className="h-5 w-5" />,
      items: [
        "Profile Management",
        "Leave Requests",
        "Payslip Access",
        "Document Upload",
      ],
    },
    {
      title: "Performance Management",
      icon: <Shield className="h-5 w-5" />,
      items: [
        "Goal Setting",
        "Performance Reviews",
        "Feedback Tools",
        "Development Plans",
      ],
    },
    {
      title: "Training & Development",
      icon: <AlertTriangle className="h-5 w-5" />,
      items: [
        "Course Management",
        "Skill Tracking",
        "Certification Monitoring",
        "Learning Paths",
      ],
    },
    {
      title: "Payroll & Benefits",
      icon: <CreditCard className="h-5 w-5" />,
      items: [
        "Salary Processing",
        "Benefits Administration",
        "Tax Compliance",
        "Deductions Management",
      ],
    },
    {
      title: "Employee Engagement",
      icon: <Target className="h-5 w-5" />,
      items: [
        "Survey Tools",
        "Recognition Programs",
        "Wellness Initiatives",
        "Event Management",
      ],
    },
    {
      title: "Reports & Analytics",
      icon: <BarChart3 className="h-5 w-5" />,
      items: [
        "HR Metrics",
        "Turnover Analysis",
        "Diversity Reports",
        "Custom Dashboards",
      ],
    },
    {
      title: "Compliance",
      icon: <Lock className="h-5 w-5" />,
      items: [
        "Regulatory Compliance",
        "Audit Trails",
        "Data Security",
        "Privacy Protection",
      ],
    },
  ];

  const handleSubscribe = () => {
    toast.success("Thank you for subscribing to our newsletter!");
  };

  return (
    <footer className="bg-black text-white py-16 px-4 dark:bg-white dark:text-black">
      <div className="max-w-7xl mx-auto">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {footerSections.map((section, index) => (
            <div key={index} className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 ${colors.primary} rounded-lg flex items-center justify-center text-white`}>
                  {section.icon}
                </div>
                <h3 className="text-lg font-semibold">
                  {section.title}
                </h3>
              </div>
              <ul className="space-y-2 ml-13">
                {section.items.map((item, itemIndex) => (
                  <li
                    key={itemIndex}
                    className="text-sm text-gray-300 hover:text-white transition-colors duration-200 cursor-pointer dark:text-gray-700 dark:hover:text-black"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer Bottom */}
        <div className="border-t border-gray-800 pt-8 dark:border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              <Link href="#" target="_blank" rel="noopener noreferrer">
                <span className="rounded-lg overflow-hidden" style={{ width: 50, height: 50, display: "inline-block" }}>
                  <Logo className="w-full h-full" />
                </span>
              </Link>
              <div>
                <div className="text-lg font-semibold">StepUp HRM </div>
                <div className="text-sm text-gray-400 dark:text-gray-600">Simplifying HR Management</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-6 text-sm">
              <Link
                href="https://stepuphrm.com/"
                className="text-gray-300 hover:text-white transition-colors duration-200 dark:text-gray-600 dark:hover:text-black"
              >
                Home
              </Link>
              
              <Link
                href="https://stepuphrm.com/demo"
                className="text-gray-300 hover:text-white transition-colors duration-200 dark:text-gray-600 dark:hover:text-black"
              >
                Contact Us
              </Link>
              <Link
                href="/https://stepuphrm.com/about"
                className="text-gray-300 hover:text-white transition-colors duration-200 dark:text-gray-600 dark:hover:text-black"
              >
                About
              </Link>
              <Link
                href="https://stepuphrm.com/solutions"
                className="text-gray-300 hover:text-white transition-colors duration-200 dark:text-gray-600 dark:hover:text-black"
              >
               Solutions
              </Link>
             <Button
               onClick={handleSubscribe}
               className="ml-2 rounded-md bg-[#FFD51E] text-black px-3 py-1 text-sm"
             >
               Subscribe
             </Button>
            </div>

            <div className="text-sm text-gray-400 dark:text-gray-600">
              © 2025 StepUp HRM. All rights reserved.
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default function HeroSection() {
  return (
    <>
      <HeroHeader />
      <main className="overflow-hidden">
        {/* Background Elements */}
        <div
          aria-hidden
          className="absolute inset-0 isolate hidden opacity-65 contain-strict lg:block"
        >
          <div className="w-140 h-320 -translate-y-87.5 absolute left-0 top-0 -rotate-45 rounded-full bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,hsla(0,0%,85%,.08)_0,hsla(0,0%,55%,.02)_50%,hsla(0,0%,45%,0)_80%)]" />
          <div className="h-320 absolute left-0 top-0 w-60 -rotate-45 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,hsla(0,0%,85%,.06)_0,hsla(0,0%,45%,.02)_80%,transparent_100%)] [translate:5%_-50%]" />
          <div className="h-320 -translate-y-87.5 absolute left-0 top-0 w-60 -rotate-45 bg-[radial-gradient(50%_50%_at_50%_50%,hsla(0,0%,85%,.04)_0,hsla(0,0%,45%,.02)_80%,transparent_100%)]" />
        </div>

        {/* Hero Section */}
        <section className="relative">
          <div className="relative pt-16 md:pt-24 lg:pt-36 pb-16">
            <AnimatedGroup
              variants={{
                container: {
                  visible: {
                    transition: {
                      delayChildren: 1,
                    },
                  },
                },
                item: {
                  hidden: {
                    opacity: 0,
                    y: 20,
                  },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      type: "spring",
                      bounce: 0.3,
                      duration: 2,
                    },
                  },
                },
              }}
              className="absolute inset-0 -z-20"
            >
              <Image
                src={backgroundImage}
                alt="background"
                className="absolute inset-x-0 top-56 -z-20 hidden lg:top-32 dark:block"
                width={3276}
                height={4095}
                priority // Add this to preload the image
              />
            </AnimatedGroup>
            <div className="absolute inset-0 -z-10 size-full [background:radial-gradient(125%_125%_at_50%_100%,transparent_0%,var(--color-background)_75%)]"></div>

            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center sm:mx-auto lg:mr-auto lg:mt-0">
                {/* Announcement Banner */}
                <AnimatedGroup variants={transitionVariants}>
                  <Link
                    href="#link"
                    className="hover:bg-background dark:hover:border-t-border bg-muted group mx-auto flex w-fit items-center gap-2 p-1 pl-3 rounded-full border shadow-lg shadow-zinc-950/10 transition-all duration-300 dark:border-t-white/5 dark:shadow-zinc-950 hover:shadow-xl"
                  >
                    <span className="dark:border-background block h-4 w-0.5 border-l bg-white dark:bg-zinc-700"></span>
                    <div className="bg-background group-hover:bg-muted size-5 sm:size-6 overflow-hidden rounded-full duration-500">
                      <div className="flex w-12 -translate-x-1/2 duration-500 ease-in-out group-hover:translate-x-0">
                        <span className="flex size-5 sm:size-6">
                          <ArrowRight className="m-auto size-2.5 sm:size-3" />
                        </span>
                        <span className="flex size-5 sm:size-6">
                          <ArrowRight className="m-auto size-2.5 sm:size-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </AnimatedGroup>

                {/* Main Heading */}
                <TextEffect
                  preset="fade-in-blur"
                  speedSegment={0.3}
                  as="h1"
                  className="mt-6 text-balance text-3xl sm:text-4xl md:text-5xl lg:mt-10 lg:text-6xl xl:text-[5.25rem] font-bold bg-gradient-to-r from-[#87CEEB] via-[#ADD8E6] to-[#87CEEB] bg-clip-text "
                >
                  StepUp HRM: Simplified Human Resource Management Platform
                </TextEffect>
                {/* Subtitle */}
                <TextEffect
                  per="line"
                  preset="fade-in-blur"
                  speedSegment={0.3}
                  delay={0.5}
                  as="p"
                  className="mx-auto mt-4 sm:mt-6 max-w-3xl text-balance text-sm sm:text-base md:text-lg lg:text-xl text-gray-600 dark:text-gray-300"
                >
                  Streamline HR processes, empower employees, and manage workforce seamlessly—all under one secure, intelligent platform. Transform your organizational operations with cutting-edge automation and analytics.
                </TextEffect>

                {/* CTA Buttons */}
                <AnimatedGroup
                  variants={{
                    container: {
                      visible: {
                        transition: {
                          staggerChildren: 0.05,
                          delayChildren: 0.75,
                        },
                      },
                    },
                    ...transitionVariants,
                  }}
                  className="mt-8 sm:mt-10 flex flex-col items-center justify-center gap-4 md:flex-row"
                >
                  <div className={`bg-gradient-to-r from-[#008080] to-[#006666] rounded-[calc(var(--radius-xl)+0.125rem)] p-0.5`}>
                    <Button
                      asChild
                      size="lg"
                      className={`rounded-xl px-6 sm:px-8 py-3 text-sm sm:text-base font-semibold ${colors.secondary} ${colors.secondaryHover}`}
                    >
                      <Link href="/auth/signin" className="flex items-center">
                        <span className="text-nowrap">Sign In</span>
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </AnimatedGroup>

                {/* Trust Indicators */}
                <div className="mt-12 text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                    Trusted by 500+ organizations worldwide
                  </p>
                  <div className="flex items-center justify-center space-x-8 opacity-60">
                    <div className="text-2xl font-bold text-gray-400">ENTERPRISE</div>
                    <div className="text-2xl font-bold text-gray-400">STARTUP</div>
                    <div className="text-2xl font-bold text-gray-400">NON-PROFIT</div>
                    <div className="text-2xl font-bold text-gray-400">GOVERNMENT</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <FeaturesSection />
        
        

        {/* Additional Features Highlight */}
        <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-[#008080]/10 dark:from-gray-900 dark:to-[#008080]/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <Badge className={`mb-4 ${colors.secondary} dark:${colors.secondary}`}>
                Advanced Capabilities
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Built for Modern Organizations
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Leverage cutting-edge technology to stay ahead of the competition and provide exceptional support to your employees.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 ${colors.primary} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    <Zap className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">AI-Powered Insights</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      Advanced machine learning algorithms analyze employee data and predict trends with 99.7% accuracy.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 ${colors.secondary} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    <Smartphone className="h-6 w-6 text-black" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Mobile-First Experience</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      Responsive design ensures seamless access across all devices, from desktop computers to mobile phones.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 ${colors.dark} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    <Globe className="h-6 w-6 text-white dark:text-black" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Global Workforce Support</h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      Handle multi-regional teams with localized compliance and multi-language support.
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className={`${colors.primary} rounded-2xl p-8 text-white`}>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">System Performance</h3>
                      <Badge className="bg-white/20 text-white">Live</Badge>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Processing Speed</span>
                          <span>98.5%</span>
                        </div>
                        <div className="w-full bg-white/20 rounded-full h-2">
                          <div className="bg-[#FFD51E] h-2 rounded-full" style={{ width: '98.5%' }}></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Customer Satisfaction</span>
                          <span>96.8%</span>
                        </div>
                        <div className="w-full bg-white/20 rounded-full h-2">
                          <div className="bg-[#FFD51E] h-2 rounded-full" style={{ width: '96.8%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Integration Section */}
        <section className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <Badge className={`mb-4 ${colors.secondary} dark:${colors.secondary}`}>
                Integrations
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Seamless Integration with Your Existing Systems
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Connect StepUp HRM with your enterprise systems, productivity tools, and third-party services through our robust API ecosystem.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8">
              {[
                { name: "Workday", icon: "🏢" },
                { name: "QuickBooks", icon: "📊" },
                { name: "Salesforce", icon: "☁️" },
                { name: "DocuSign", icon: "✍️" },
                { name: "ADP", icon: "💼" },
                { name: "Slack", icon: "💬" },
                { name: "Microsoft", icon: "🏢" },
                { name: "Google", icon: "🔍" },
                { name: "Zapier", icon: "⚡" },
                { name: "API Access", icon: "🔗" },
                { name: "Webhooks", icon: "🔔" },
                { name: "SSO", icon: "🔐" }
              ].map((integration, index) => (
                <div
                  key={index}
                  className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border hover:shadow-md transition-all duration-300 text-center group"
                >
                  <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">
                    {integration.icon}
                  </div>
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {integration.name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <CTASection />

        {/* Contact Section - keeping original functionality */}
        <section className="bg-background pb-12 pt-12 md:pb-24 md:pt-16">
          <div className="group relative m-auto max-w-5xl px-4 sm:px-6">
            <div className="absolute inset-0 z-10 flex scale-95 items-center justify-center opacity-0 duration-500 group-hover:scale-100 group-hover:opacity-100">
              <Link
                href="#"
                className={`block text-sm duration-150 hover:opacity-75 ${colors.primary} text-white px-6 py-3 rounded-lg shadow-lg ${colors.primaryHover} transition-all`}
              >
                <span className="flex items-center">
                  Contact us
                  <ChevronRight className="ml-1 inline-block size-4" />
                </span>
              </Link>
            </div>

            <div className="group-hover:blur-sm mx-auto mt-8 sm:mt-12 grid max-w-2xl grid-cols-4 gap-x-8 sm:gap-x-12 gap-y-6 sm:gap-y-8 transition-all duration-500 group-hover:opacity-50">
              <div className="flex justify-center items-center">
                <div className={`w-16 h-16 ${colors.primary} rounded-lg flex items-center justify-center`}>
                  <Shield className="h-8 w-8 text-white" />
                </div>
              </div>
              <div className="flex justify-center items-center">
                <div className={`w-16 h-16 ${colors.secondary} rounded-lg flex items-center justify-center`}>
                  <Award className="h-8 w-8 text-black" />
                </div>
              </div>
              <div className="flex justify-center items-center">
                <div className={`w-16 h-16 ${colors.dark} rounded-lg flex items-center justify-center`}>
                  <Target className="h-8 w-8 text-white dark:text-black" />
                </div>
              </div>
              <div className="flex justify-center items-center">
                <div className={`w-16 h-16 ${colors.primary} rounded-lg flex items-center justify-center`}>
                  <Zap className="h-8 w-8 text-white" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Enhanced Footer */}
      <Footer />
    </>
  );
};

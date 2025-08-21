"use client";

import React, { useState } from "react";

import Link from "next/link";

import PhoneAuthModal from "../modules/auth/PhoneAuthModal";
import { Button } from "../ui/button";
import { logoutUser } from "@/services/login";
import { useRouter } from "next/navigation";
import { useUser } from "@/contexts/userContext";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const router = useRouter();

  const navigationItems = [
    { name: "Home", path: "/" },
    { name: "Log In", path: "/login" },
    { name: "Users", path: "/users" },
    { name: "Messages", path: "/messages/" },
  ];

  const { refreshUser } = useUser();

  const handleLogOut = async () => {
    await logoutUser();
    refreshUser();
    router.push("/login");
  };

  return (
    <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border shadow-elegant">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center space-x-2 hover:opacity-80 transition-smooth"
          >
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-black font-bold text-lg">W</span>
            </div>
            <span className="text-xl font-bold font-display bg-gradient-hero bg-clip-text">
              WearGic
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigationItems.map((item) => (
              <Link
                key={item.name}
                href={item.path}
                className="text-foreground hover:text-accent font-medium transition-smooth relative group"
              >
                {item.name}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-accent transition-all duration-300 group-hover:w-full"></span>
              </Link>
            ))}
            <Button onClick={() => handleLogOut()}>Log Out</Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-border">
            <div className="flex flex-col space-y-4">
              {navigationItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.path}
                  className="text-foreground hover:text-accent font-medium transition-smooth py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <PhoneAuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </nav>
  );
};

export default Navbar;

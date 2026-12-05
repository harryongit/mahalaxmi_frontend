"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/src/components/temple/Navbar";
import { Footer } from "@/src/components/temple/Footer";
import { PageHero } from "@/src/components/temple/PageHero";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { serviceApi, paymentApi, closeRazorpayOverlay } from "@/src/lib/api";
import { useAuth } from "@/src/context/AuthContext";
import { useRazorpay } from "react-razorpay";
import { motion, AnimatePresence } from "framer-motion";
import { formatDate } from "@/src/lib/utils";
import { contentApi } from "@/src/lib/api";
import { toast } from "sonner";
import { PhoneInputWithCountry } from "@/src/components/temple/PhoneInputWithCountry";
import {
  Country,
  DEFAULT_COUNTRY,
  parsePhoneInput,
  formatPhoneNumber,
  validatePhoneNumber,
} from "@/src/lib/countryCodes";
import {
  Check,
  Calendar as CalendarIcon,
  Clock,
  Flame,
  ShieldCheck,
  Gift,
  CheckCircle2,
  Info,
  Edit,
  ArrowRight,
  ArrowLeft,
  MessageCircle,
  Package,
  Sparkles,
  X,
  User,
  Phone,
  Heart,
  Star,
  BookOpen,
  HelpCircle,
  Image as ImageIcon,
  ChevronDown,
  Loader2,
  Lock,
} from "lucide-react";



const CHECKOUT_GOTRA_OPTIONS = [
  "Kashyapa",
  "Atri",
  "Bharadvaja",
  "Bhrigu",
  "Gautama",
  "Jamadagni",
  "Vasishta",
  "Vishvamitra",
  "Agastya",
  "Angirasa",
  "Parashara",
  "Shandilya",
];

function CheckoutForm({ dbService }: { dbService: any }) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isLoggedIn, refreshUser, updateUserLocal } = useAuth();
  const userEditedGotraRef = useRef(false);

  const initialName = searchParams.get("name") || "";
  const initialMobileRaw = searchParams.get("mobile") || "";
  const initialParsedPhone = parsePhoneInput(initialMobileRaw, DEFAULT_COUNTRY);
  const initialMobileFormatted = formatPhoneNumber(
    initialParsedPhone.nationalNumber,
    initialParsedPhone.detectedCountry
  );

  const { data: festivalDates, isLoading: isFestivalsLoading } = useQuery({
    queryKey: ["festivalDates"],
    queryFn: contentApi.getFestivalDates,
  });

  const { Razorpay } = useRazorpay();

  const selectedPuja = dbService;

  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedAddons, setSelectedAddons] = useState<Record<string, number>>({});
  const [addonCategoryTab, setAddonCategoryTab] = useState<string>("All");

  // Dynamic Chadhava & Naivadya category services fetched from backend API
  const { data: dbAddons = [], isLoading: isAddonsLoading } = useQuery({
    queryKey: ["chadhavaNaivadyaServices"],
    queryFn: () => serviceApi.getAddOns(),
    staleTime: 5 * 1000,
    refetchOnMount: true,
  });

  const allOfferings: any[] = Array.isArray(dbAddons)
    ? dbAddons
    : Array.isArray((dbAddons as any)?.data)
      ? (dbAddons as any).data
      : [];

  // Filter only Chadhava and Naivadya offerings
  const filteredOfferings = allOfferings.filter((s: any) => {
    if (s.is_active === false) return false;
    const cat = (s.category || "").toLowerCase();
    const isTarget = cat.includes("chadhava") || cat.includes("naivadya") || cat.includes("naivedya") || [2, 3].includes(s.category_id);
    if (!isTarget) return false;

    if (addonCategoryTab === "Chadhava") return cat.includes("chadhava") || s.category_id === 2;
    if (addonCategoryTab === "Naivadya") return cat.includes("naivadya") || cat.includes("naivedya") || s.category_id === 3;
    return true;
  });

  // Active Step State: 1 = Seva & Addons | 2 = Devotee Details
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);

  // Tab State inside Step 1 Details: 'overview' | 'benefits' | 'process' | 'gallery' | 'reviews' | 'faqs'
  const [detailsTab, setDetailsTab] = useState<"overview" | "benefits" | "process" | "gallery" | "reviews" | "faqs">("overview");

  // Form Fields
  const [name, setName] = useState(initialName);
  const [mobileCountry, setMobileCountry] = useState<Country>(initialParsedPhone.detectedCountry);
  const [mobile, setMobile] = useState(initialMobileFormatted);
  const [whatsappCountry, setWhatsappCountry] = useState<Country>(initialParsedPhone.detectedCountry);
  const [whatsapp, setWhatsapp] = useState(initialMobileFormatted);
  const [gotra, setGotra] = useState("Kashyapa");
  const [dontKnowGotra, setDontKnowGotra] = useState(false);
  const [sankalp, setSankalp] = useState("Family Health, Prosperity & Well-being");
  const [customSankalp, setCustomSankalp] = useState("");
  const [participatingMembers, setParticipatingMembers] = useState("");

  // Payment & Booking Reference State
  const [isPaying, setIsPaying] = useState(false);
  const [bookingRef, setBookingRef] = useState("");

  // Aashirwad Box & Address State
  const [wantAashirwadBox, setWantAashirwadBox] = useState<"yes" | "no" | null>(null);
  const [pincode, setPincode] = useState("");
  const [cityName, setCityName] = useState("");
  const [stateName, setStateName] = useState("");
  const [houseNo, setHouseNo] = useState("");
  const [roadArea, setRoadArea] = useState("");
  const [landmark, setLandmark] = useState("");

  // Confirmation Modal & Success State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (initialName && !name) setName(initialName);
    if (initialMobileFormatted && !mobile) {
      setMobileCountry(initialParsedPhone.detectedCountry);
      setMobile(initialMobileFormatted);
      if (!whatsapp) {
        setWhatsappCountry(initialParsedPhone.detectedCountry);
        setWhatsapp(initialMobileFormatted);
      }
    }
  }, [initialName, initialMobileFormatted]);

  // Auto-fill devotee details (including Country Code, Gotra & Aashirwad address) whenever logged-in user data loads or updates
  useEffect(() => {
    if (!isLoggedIn || !user) return;

    const cleanUserName = user.name && !String(user.name).startsWith("gAAAAA") ? String(user.name).trim() : "";
    const rawUserMobile = user.mobile && !String(user.mobile).startsWith("gAAAAA") ? String(user.mobile).trim() : "";

    if (cleanUserName) setName((prev) => prev || cleanUserName);
    if (rawUserMobile) {
      const parsedUserPhone = parsePhoneInput(rawUserMobile, DEFAULT_COUNTRY);
      const formattedUserPhone = formatPhoneNumber(
        parsedUserPhone.nationalNumber,
        parsedUserPhone.detectedCountry
      );
      if (formattedUserPhone) {
        setMobile((prev) => {
          if (prev) return prev;
          setMobileCountry(parsedUserPhone.detectedCountry);
          return formattedUserPhone;
        });
        setWhatsapp((prev) => {
          if (prev) return prev;
          setWhatsappCountry(parsedUserPhone.detectedCountry);
          return formattedUserPhone;
        });
      }
    }
    if (!userEditedGotraRef.current && user.gotra && String(user.gotra).trim()) {
      const rawGotra = String(user.gotra).trim();
      const matched =
        CHECKOUT_GOTRA_OPTIONS.find((opt) => opt.toLowerCase() === rawGotra.toLowerCase()) || rawGotra;
      setGotra(matched);
      setDontKnowGotra(false);
    }
    if (user.pin_code && String(user.pin_code).trim()) {
      setPincode((prev) => prev || String(user.pin_code).trim());
    }
    if (user.city && String(user.city).trim()) {
      setCityName((prev) => prev || String(user.city).trim());
    }
    if (user.state && String(user.state).trim()) {
      setStateName((prev) => prev || String(user.state).trim());
    }
    if (user.house_no && String(user.house_no).trim()) {
      setHouseNo((prev) => prev || String(user.house_no).trim());
    }
    if (user.road_area && String(user.road_area).trim()) {
      setRoadArea((prev) => prev || String(user.road_area).trim());
    }
    if (user.landmark && String(user.landmark).trim()) {
      setLandmark((prev) => prev || String(user.landmark).trim());
    }
  }, [isLoggedIn, user]);

  const toggleAddon = (id: string, price: number) => {
    setSelectedAddons((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = price;
      return next;
    });
  };

  const AASHIRWAD_BOX_PRICE = 120;
  const sevasTotal = selectedPuja.price;
  const addonsTotal = Object.values(selectedAddons).reduce((a, b) => a + b, 0);
  const aashirwadBoxTotal = wantAashirwadBox === "yes" ? AASHIRWAD_BOX_PRICE : 0;
  const totalAmount = sevasTotal + addonsTotal + aashirwadBoxTotal;

  const matchedOccasion = festivalDates?.find((d: any) => d.date === selectedDate)?.occasion;

  const formatReadableDate = (dateStr: string) => {
    try {
      return formatDate(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const handleProceedToStep2 = () => {
    setCheckoutStep(2);
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  const handleProceedToConfirmModal = (e: React.FormEvent) => {
    e.preventDefault();
    const mobileCheck = validatePhoneNumber(mobile, mobileCountry);
    const whatsappCheck = validatePhoneNumber(whatsapp, whatsappCountry);

    if (!name.trim()) {
      toast.error("Please enter Devotee Full Name");
      return;
    }
    if (!mobileCheck.isValid) {
      toast.error(mobileCheck.error || "Please enter a valid Mobile Number");
      return;
    }
    if (!whatsappCheck.isValid) {
      toast.error(whatsappCheck.error || "Please enter a valid WhatsApp Number for puja photo/video updates");
      return;
    }
    const finalSankalp = customSankalp.trim() || sankalp.trim();
    if (!finalSankalp) {
      toast.error("Please select or specify your Sankalpa / Prayer intention");
      return;
    }
    if (wantAashirwadBox === "yes") {
      if (!pincode.trim()) {
        toast.error("Please enter Delivery Pincode");
        return;
      }
      if (!cityName.trim()) {
        toast.error("Please enter City");
        return;
      }
      if (!stateName.trim()) {
        toast.error("Please enter State");
        return;
      }
      if (!houseNo.trim()) {
        toast.error("Please enter House / Building Number");
        return;
      }
      if (!roadArea.trim()) {
        toast.error("Please enter Road / Area name");
        return;
      }
    }
    setShowConfirmModal(true);
  };

  const handleFinalSubmitAndPay = async () => {
    setIsPaying(true);
    try {
      // 1. Create order on backend (returns Razorpay order_id, amount in paise, key_id)
      const order = await paymentApi.createOrder(totalAmount);

      const razorpayKey =
        (order as any).key_id ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
        "rzp_live_U8GRktfHp8SG37";

      // 2. Ensure Razorpay script is loaded dynamically
      if (typeof window !== "undefined" && !(window as any).Razorpay) {
        await new Promise((resolve) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.async = true;
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });
      }

      // Build offerings summary string
      const selectedAddonsList = allOfferings.filter((a: any) => selectedAddons[a.id]);
      const addonParts = selectedAddonsList.map((a: any) => `${a.title} (₹${a.price})`);
      if (wantAashirwadBox === "yes") {
        addonParts.push(`Aashirwad Box (₹${AASHIRWAD_BOX_PRICE})`);
      }
      const addonsSummary = addonParts.join(", ");

      // Build delivery address string
      const deliveryAddress = wantAashirwadBox === "yes"
        ? `${houseNo}, ${roadArea}, ${landmark ? landmark + ", " : ""}${cityName}, ${stateName} - ${pincode}`
        : "Sanctum distribution (No postal shipping)";

      const finalGotra = dontKnowGotra ? "Kashyapa" : (gotra || "Kashyapa");
      const finalSankalp = customSankalp.trim() || sankalp.trim();
      const fullMobileE164 = `${mobileCountry.dialCode}${mobile.replace(/\D/g, "")}`;
      const fullWhatsappE164 = `${whatsappCountry.dialCode}${whatsapp.replace(/\D/g, "")}`;

      let paymentHandled = false;
      let pollTimer: ReturnType<typeof setInterval> | null = null;
      let pollInFlight = false;
      let pollCount = 0;
      let rzpay: any = null;

      const stopOrderPolling = () => {
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
      };

      const completeBookingPayment = async (paymentResponse: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature?: string;
      }) => {
        if (paymentHandled) return;
        paymentHandled = true;
        stopOrderPolling();
        closeRazorpayOverlay(rzpay);
        setShowConfirmModal(false);
        setIsPaying(true);

        try {
          const verifyRes = await paymentApi.verifySignature({
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_signature: paymentResponse.razorpay_signature,
          });

          if (verifyRes.status === "success") {
            const payload = {
              userName: name.trim(),
              mobile: fullMobileE164,
              whatsapp: fullWhatsappE164,
              gotra: finalGotra,
              familyMembers: participatingMembers.trim() || undefined,
              sankalp: finalSankalp,
              address: deliveryAddress,
              ...(wantAashirwadBox === "yes"
                ? {
                    pin_code: pincode.trim(),
                    city: cityName.trim(),
                    state: stateName.trim(),
                    house_no: houseNo.trim(),
                    road_area: roadArea.trim(),
                    landmark: landmark.trim(),
                  }
                : {}),
              addons: addonsSummary || undefined,
              pujaTitle: selectedPuja.title,
              amount: totalAmount,
              bookingDate: new Date().toISOString(),
              pujaSlotDate: selectedDate,
              paymentMode: "Razorpay",
              paymentStatus: "Paid & Confirmed",
              transactionId: paymentResponse.razorpay_payment_id,
              service_slug: dbService ? dbService.slug : selectedPuja.id,
            };

            const { bookingApi } = await import("@/src/lib/api");
            const res = await bookingApi.createBooking(payload);
            if (isLoggedIn) {
              updateUserLocal({
                ...(!user?.name || user.name === "Devotee" ? { name: name.trim() } : {}),
                ...(!user?.gotra ? { gotra: finalGotra } : {}),
                ...(wantAashirwadBox === "yes" && !user?.pin_code
                  ? {
                      pin_code: pincode.trim(),
                      city: cityName.trim(),
                      state: stateName.trim(),
                      house_no: houseNo.trim(),
                      road_area: roadArea.trim(),
                      landmark: landmark.trim(),
                      address: deliveryAddress,
                    }
                  : {}),
              });
              queryClient.invalidateQueries({ queryKey: ["user"] });
              await refreshUser();
            }

            setBookingRef(res?.data?.bookingRef || res?.bookingRef || `AMB-${Date.now().toString().slice(-6)}`);
            setShowConfirmModal(false);
            setIsSuccess(true);
            if (typeof window !== "undefined") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
            toast.success("Seva booked successfully! May Shri Ambabai Mata bless you.");
          }
        } catch (verifyErr: any) {
          console.error("Payment verification failed:", verifyErr);
          toast.error(verifyErr?.message || "Payment verification failed. Please contact temple support.");
        } finally {
          setIsPaying(false);
        }
      };

      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: (order.currency || "INR") as "INR",
        name: "Shri Ambabai Mahalaxmi Mandir",
        description: `${selectedPuja.title} - Seva Booking`,
        order_id: order.order_id,
        handler: async (response: any) => {
          await completeBookingPayment({
            razorpay_order_id: response.razorpay_order_id || order.order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        prefill: {
          name: name.trim(),
          contact: fullMobileE164,
        },
        theme: {
          color: "#3C0F1A",
        },
        modal: {
          ondismiss: async () => {
            stopOrderPolling();
            if (paymentHandled) return;

            // Check live Razorpay status once in case UPI QR payment completed just before modal closed
            if (order.order_id && !order.order_id.startsWith("order_test_")) {
              try {
                await new Promise((r) => setTimeout(r, 400));
                const statusRes = await paymentApi.getOrderStatus(order.order_id);
                if (statusRes?.paid && statusRes?.payment_id) {
                  await completeBookingPayment({
                    razorpay_order_id: order.order_id,
                    razorpay_payment_id: statusRes.payment_id,
                  });
                  return;
                }
              } catch {
                // Fall through to cancellation handling
              }
            }

            setIsPaying(false);
            toast.error("Payment was incomplete / cancelled.");
            try {
              const cancelPayload = {
                userName: name.trim(),
                mobile: fullMobileE164,
                whatsapp: fullWhatsappE164,
                gotra: finalGotra,
                familyMembers: participatingMembers.trim() || undefined,
                sankalp: finalSankalp,
                address: deliveryAddress,
                addons: addonsSummary || undefined,
                pujaTitle: selectedPuja.title,
                amount: totalAmount,
                bookingDate: new Date().toISOString(),
                pujaSlotDate: selectedDate,
                paymentMode: "Razorpay",
                paymentStatus: "Payment Failed",
                transactionId: `CANCELLED-${Date.now().toString().slice(-6)}`,
                service_slug: dbService ? dbService.slug : selectedPuja.id,
              };
              const { bookingApi } = await import("@/src/lib/api");
              await bookingApi.createBooking(cancelPayload);
            } catch (e) {
              console.error("Failed to record cancelled booking:", e);
            }
          },
        },
      };

      const RzpConstructor = (window as any).Razorpay;
      if (RzpConstructor) {
        rzpay = new RzpConstructor(options);
        rzpay.on("payment.failed", async function (resp: any) {
          stopOrderPolling();
          if (paymentHandled) return;

          const failReason = resp?.error?.description || "Payment failed or declined by bank";
          toast.error(`Payment Failed: ${failReason}`);
          setIsPaying(false);

          try {
            const failPayload = {
              userName: name.trim(),
              mobile: fullMobileE164,
              whatsapp: fullWhatsappE164,
              gotra: finalGotra,
              familyMembers: participatingMembers.trim() || undefined,
              sankalp: finalSankalp,
              address: deliveryAddress,
              addons: addonsSummary || undefined,
              pujaTitle: selectedPuja.title,
              amount: totalAmount,
              bookingDate: new Date().toISOString(),
              pujaSlotDate: selectedDate,
              paymentMode: "Razorpay",
              paymentStatus: "Payment Failed",
              transactionId: resp?.error?.metadata?.payment_id || `FAILED-${Date.now().toString().slice(-6)}`,
              service_slug: dbService ? dbService.slug : selectedPuja.id,
            };
            const { bookingApi } = await import("@/src/lib/api");
            await bookingApi.createBooking(failPayload);
          } catch (e) {
            console.error("Failed to record failed booking:", e);
          }
        });
        rzpay.open();

        // Live UPI QR fallback: poll backend order-status so confirmation UI shows immediately once captured
        if (order.order_id && !order.order_id.startsWith("order_test_")) {
          pollTimer = setInterval(async () => {
            if (paymentHandled || pollInFlight) return;
            pollCount += 1;
            if (pollCount > 360) {
              stopOrderPolling();
              return;
            }
            pollInFlight = true;
            try {
              const statusRes = await paymentApi.getOrderStatus(order.order_id);
              if (statusRes?.paid && statusRes?.payment_id && !paymentHandled) {
                await completeBookingPayment({
                  razorpay_order_id: order.order_id,
                  razorpay_payment_id: statusRes.payment_id,
                });
              }
            } catch {
              // Ignore transient polling errors
            } finally {
              pollInFlight = false;
            }
          }, 2500);
        }
      } else {
        toast.error("Razorpay gateway could not be loaded. Please check your connection.");
        setIsPaying(false);
      }
    } catch (err: any) {
      console.error("Booking initialization failed:", err);
      toast.error(err?.message || "Failed to initialize payment. Please try again.");
      setIsPaying(false);
    }
  };

  const parseTabItems = (val: any): any[] => {
    if (!val) return [];
    if (typeof val === "string") {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return Array.isArray(val) ? val : [];
  };

  const benefitsList = parseTabItems(selectedPuja?.benefits).filter(
    (b: any) => b && (String(b.title || "").trim() || String(b.desc || "").trim())
  );
  const processList = parseTabItems(selectedPuja?.process).filter(
    (p: any) => p && (String(p.title || "").trim() || String(p.desc || "").trim())
  );
  const galleryList = parseTabItems(selectedPuja?.gallery).filter(
    (img: any) => typeof img === "string" && img.trim().length > 0
  );
  const reviewsList = parseTabItems(selectedPuja?.reviews).filter(
    (r: any) => r && (String(r.name || "").trim() || String(r.text || "").trim())
  );
  const faqsList = parseTabItems(selectedPuja?.faqs).filter(
    (f: any) => f && (String(f.q || "").trim() || String(f.a || "").trim())
  );

  const tabsList = [
    { id: "overview" as const, label: "Overview", icon: BookOpen },
    ...(benefitsList.length > 0 ? [{ id: "benefits" as const, label: "Benefits", icon: Heart }] : []),
    ...(processList.length > 0 ? [{ id: "process" as const, label: "Process", icon: Sparkles }] : []),
    ...(galleryList.length > 0 ? [{ id: "gallery" as const, label: "Gallery", icon: ImageIcon }] : []),
    ...(reviewsList.length > 0 ? [{ id: "reviews" as const, label: "Reviews", icon: Star }] : []),
    ...(faqsList.length > 0 ? [{ id: "faqs" as const, label: "FAQs", icon: HelpCircle }] : []),
  ];

  useEffect(() => {
    if (!tabsList.some((t) => t.id === detailsTab)) {
      setDetailsTab("overview");
    }
  }, [detailsTab, benefitsList.length, processList.length, galleryList.length, reviewsList.length, faqsList.length]);

  return (
    <div className="container-temple max-w-6xl mx-auto px-4 sm:px-6 space-y-6">

      {/* TOP NAVIGATION & SLEEK FLOATING WIZARD STEPPER TAB BAR */}
      {!isSuccess && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <Link
            href="/rituals"
            className="inline-flex items-center gap-1.5 self-start px-3.5 py-2.5 rounded-xl border border-amber-300/80 bg-white text-stone-700 hover:text-amber-950 hover:border-amber-500 shadow-sm text-xs font-bold transition-all shrink-0"
          >
            <ArrowLeft className="size-3.5 text-amber-800" />
            <span>Back to Rituals</span>
          </Link>

          <div className="bg-white rounded-2xl p-2 border border-amber-300/80 shadow-sm flex items-center justify-between w-full max-w-xl mx-auto text-xs">
            <button
              type="button"
              onClick={() => setCheckoutStep(1)}
              className={`flex-1 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all cursor-pointer ${checkoutStep === 1
                ? "bg-[#3C0F1A] text-white shadow-md"
                : "text-stone-600 hover:text-stone-900"
                }`}
            >
              <span className="size-5 rounded-full bg-[var(--gold)] text-stone-950 text-[11px] font-bold flex items-center justify-center shadow-xs">
                1
              </span>
              <span>Step 1: Puja & Add-ons</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCheckoutStep(2);
                window.scrollTo({ top: 120, behavior: "smooth" });
              }}
              className={`flex-1 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all cursor-pointer ${checkoutStep === 2
                ? "bg-[#3C0F1A] text-white shadow-md"
                : "text-stone-600 hover:text-stone-900"
                }`}
            >
              <span className="size-5 rounded-full bg-[var(--gold)] text-stone-950 text-[11px] font-bold flex items-center justify-center shadow-xs">
                2
              </span>
              <span>Step 2: Devotee Details</span>
            </button>
          </div>

          <div className="hidden md:block w-[132px] shrink-0" aria-hidden="true" />
        </div>
      )}

      {!isSuccess ? (
        <AnimatePresence mode="wait">
          {/* STEP 1: CLEAN TWO-COLUMN LAYOUT */}
          {checkoutStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="grid lg:grid-cols-[1fr_400px] gap-6 items-start">
                {/* LEFT SIDE: CHADHAVA & NAIVADYA CATEGORY SERVICES */}
                <div className="rounded-3xl border border-amber-300/80 bg-white p-5 sm:p-6 shadow-md space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                    <div className="flex items-center gap-2">
                      <Gift className="size-5 text-amber-800" />
                      <div>
                        <h3 className="font-serif text-lg font-bold text-stone-900 leading-tight">
                          Chadhava & Naivadya Offerings (Optional)
                        </h3>
                        <p className="text-[11px] text-stone-500">
                          Sacred Otee, Saree, and Mahanaivedya Bhog offered to Goddess Ambabai.
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 shrink-0">
                      {Object.keys(selectedAddons).length} Selected
                    </span>
                  </div>

                  {/* Chadhava & Naivadya Filter Tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {[
                      { id: "All", name: "All Offerings", icon: "✨" },
                      { id: "Chadhava", name: "Chadhava (Otee/Saree)", icon: "📿" },
                      { id: "Naivadya", name: "Naivadya (Bhog)", icon: "🍃" },
                    ].map((tab) => {
                      const isSelected = addonCategoryTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setAddonCategoryTab(tab.id)}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${isSelected
                            ? "bg-[#3C0F1A] text-white shadow-xs"
                            : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                            }`}
                        >
                          <span className="text-xs">{tab.icon}</span>
                          <span>{tab.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Chadhava & Naivadya Services List */}
                  {isAddonsLoading ? (
                    <div className="flex items-center justify-center py-8 text-stone-500 gap-2">
                      <Loader2 className="size-5 animate-spin text-amber-700" />
                      <span className="text-xs">Loading offerings...</span>
                    </div>
                  ) : filteredOfferings.length === 0 ? (
                    <div className="text-center py-6 text-stone-500 text-xs">
                      No offerings currently available in this category.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredOfferings.map((offering: any) => {
                        const active = !!selectedAddons[offering.id];
                        return (
                          <div
                            key={offering.id}
                            onClick={() => toggleAddon(offering.id, offering.price)}
                            className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3.5 cursor-pointer ${active
                              ? "bg-amber-50/80 border-amber-500 text-amber-950 shadow-xs ring-1 ring-amber-400/40"
                              : "bg-white border-stone-200 hover:border-amber-300 hover:shadow-2xs"
                              }`}
                          >
                            <img
                              src={offering.image || "/assets/default-service.jpg"}
                              alt={offering.title}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/assets/default-service.jpg";
                              }}
                              className="size-14 rounded-xl object-cover shrink-0 border border-stone-200"
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <h4 className="font-serif text-xs font-bold text-stone-900 truncate">
                                    {offering.title}
                                  </h4>
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                                    {offering.category || (offering.category_id === 2 ? "Chadhava" : "Naivadya")}
                                  </span>
                                </div>
                                <span className="font-serif text-xs font-bold text-amber-900 shrink-0">
                                  +₹{offering.price}
                                </span>
                              </div>
                              {offering.description && (
                                <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5 leading-relaxed">
                                  {offering.description}
                                </p>
                              )}
                            </div>

                            <div
                              className={`size-6 rounded-xl border flex items-center justify-center shrink-0 transition-all ${active
                                ? "bg-amber-800 border-amber-800 text-white shadow-xs"
                                : "border-stone-300 bg-stone-50 text-stone-400"
                                }`}
                            >
                              {active && <Check className="size-3.5" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* RIGHT SIDE: UNCLUTTERED PUJA SUMMARY & VISUAL CALENDAR */}
                <div className="space-y-4">
                  {/* Selected Puja Summary Card */}
                  <div className="rounded-3xl border border-amber-300/80 bg-white shadow-md overflow-hidden text-xs">
                    {/* Header Banner */}
                    <div className="p-4 bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] text-white flex items-center justify-between border-b border-[var(--gold)]/30">
                      <div>
                        <span className="text-[10px] text-[var(--gold)] font-bold uppercase tracking-wider block">
                          {selectedPuja.category || "Sacred Seva"}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-gradient-gold">
                          {selectedPuja.title}
                        </h3>
                      </div>

                      <div className="text-right">
                        <span className="text-[9px] text-amber-200 uppercase block font-semibold">Dakshina</span>
                        <span className="font-serif text-2xl font-bold text-[var(--gold)]">
                          ₹{selectedPuja.price}
                        </span>
                      </div>
                    </div>

                    {/* Summary Info */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={selectedPuja.image || "/assets/default-service.jpg"}
                          onError={(e) => { (e.target as HTMLImageElement).src = "/assets/default-service.jpg"; }}
                          alt={selectedPuja.title}
                          className="size-16 rounded-xl object-cover shrink-0 border border-amber-300"
                        />
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-amber-900 block">{selectedPuja.subtitle}</span>
                          <div className="flex items-center gap-1 text-[11px] text-stone-500 font-medium">
                            <Clock className="size-3 text-amber-800" />
                            <span>{selectedPuja.time}</span>
                          </div>
                        </div>
                      </div>

                      {/* VISUAL CALENDAR SELECTOR */}
                      <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                            <CalendarIcon className="size-3.5 text-amber-800" />
                            <span>Select Puja Date *</span>
                          </label>
                          <span className="text-xs font-bold text-amber-900 bg-white px-2.5 py-0.5 rounded-lg border border-amber-300">
                            {formatReadableDate(selectedDate)}
                          </span>
                        </div>

                        <input
                          type="date"
                          required
                          min={todayStr}
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-amber-400 text-xs font-bold text-stone-900 focus:outline-none cursor-pointer"
                        />




                      </div>

                    </div>
                  </div>

                  {/* Total Dakshina Action Bar */}
                  <div className="p-4 rounded-3xl bg-[#3C0F1A] text-white flex items-center justify-between shadow-lg border border-amber-300/40">
                    <div>
                      <span className="text-[9px] text-amber-200 uppercase block font-semibold">Total Dakshina</span>
                      <span className="font-serif text-2xl font-bold text-[var(--gold)]">
                        ₹{totalAmount}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleProceedToStep2}
                      className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-[var(--gold)] to-amber-300 text-stone-950 font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Continue to Step 2</span>
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* SEPARATE INTERACTIVE TABS: Overview | Benefits | Process | Gallery | Reviews | FAQs */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">

                {/* Horizontal Tab Buttons Bar */}
                <div className="flex overflow-x-auto border-b border-stone-200 pb-2 gap-2 scrollbar-thin">
                  {tabsList.map((t) => {
                    const Icon = t.icon;
                    const active = detailsTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDetailsTab(t.id)}
                        className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${active
                          ? "bg-amber-900 text-white border-amber-900 shadow-sm"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:border-amber-300 hover:text-amber-900"
                          }`}
                      >
                        <Icon className="size-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content Panels */}
                <div className="text-xs">
                  {/* OVERVIEW TAB */}
                  {detailsTab === "overview" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 text-stone-700 leading-relaxed">
                      <h4 className="font-serif text-base font-bold text-stone-900">About {selectedPuja.title}</h4>
                      <p>{selectedPuja.description}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
                          <strong>100% Authentic Seva</strong><br />Conducted by temple Vedic pujaris.
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
                          <strong>WhatsApp Proof</strong><br />Video updates sent directly to WhatsApp.
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
                          <strong>Home Prasadam</strong><br />Consecrated prasadam courier dispatch.
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* BENEFITS TAB */}
                  {detailsTab === "benefits" && benefitsList.length > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {benefitsList.map((b: { title: string, desc: string }, i: number) => (
                        <div key={i} className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
                          <span className="font-serif font-bold text-amber-900 text-sm block">{b.title}</span>
                          <p className="text-stone-600 leading-snug">{b.desc}</p>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {/* PROCESS TAB */}
                  {detailsTab === "process" && processList.length > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                      {processList.map((p: { step: number, title: string, desc: string }, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center gap-3">
                          <span className="size-6 rounded-full bg-[#3C0F1A] text-amber-300 font-bold flex items-center justify-center shrink-0">
                            {p.step || i + 1}
                          </span>
                          <div>
                            <strong className="text-stone-900 block font-bold">{p.title}</strong>
                            <span className="text-stone-600">{p.desc}</span>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {/* GALLERY TAB */}
                  {detailsTab === "gallery" && galleryList.length > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {galleryList.map((img: string, i: number) => (
                        <img key={i} src={img} alt="Puja Photo" className="h-32 w-full rounded-xl object-cover border border-stone-200 shadow-xs" />
                      ))}
                    </motion.div>
                  )}

                  {/* REVIEWS TAB */}
                  {detailsTab === "reviews" && reviewsList.length > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2.5">
                      {reviewsList.map((r: { name: string, text: string }, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                          <div className="flex justify-between items-center font-bold text-stone-900">
                            <span>{r.name}</span>
                            <span className="text-amber-500">★★★★★</span>
                          </div>
                          <p className="text-stone-600 italic">"{r.text}"</p>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {/* FAQS TAB */}
                  {detailsTab === "faqs" && faqsList.length > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                      {faqsList.map((f: { q: string, a: string }, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                          <strong className="text-stone-900 block font-bold">Q: {f.q}</strong>
                          <p className="text-stone-600">A: {f.a}</p>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </div>
              </div>

            </motion.div>
          )}

          {/* STEP 2: DEVOTEE DETAILS */}
          {checkoutStep === 2 && (
            <motion.form
              key="step2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleProceedToConfirmModal}
              className="space-y-4 max-w-3xl mx-auto text-xs"
            >
              <div className="rounded-3xl border border-amber-300/80 bg-white p-5 sm:p-7 shadow-xl space-y-5">
                <div className="border-b border-stone-200 pb-3">
                  <h3 className="font-serif text-2xl font-bold text-stone-900">
                    Step 2: Participant Details & Gotra
                  </h3>
                  <p className="text-xs text-stone-500 mt-1">
                    Panditji will recite your Gotra and family member names during the live ritual.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5 text-xs">Devotee Full Name <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ananya Deshmukh"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-[40px] px-4 rounded-xl bg-white border border-stone-300 text-sm font-medium text-stone-900 focus:border-amber-600 focus:ring-1 focus:ring-amber-500/25 focus:outline-none shadow-2xs"
                    />
                  </div>

                  <div>
                    <PhoneInputWithCountry
                      id="checkout-mobile-input"
                      label="Mobile Number"
                      country={mobileCountry}
                      onCountryChange={setMobileCountry}
                      phoneNumber={mobile}
                      onPhoneNumberChange={setMobile}
                      showCountryLabel={false}
                      required
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <PhoneInputWithCountry
                    id="checkout-whatsapp-input"
                    label="WhatsApp Number for Photo/Video Updates"
                    country={whatsappCountry}
                    onCountryChange={setWhatsappCountry}
                    phoneNumber={whatsapp}
                    onPhoneNumberChange={setWhatsapp}
                    required
                    rightAction={
                      <button
                        type="button"
                        onClick={() => {
                          setWhatsappCountry(mobileCountry);
                          setWhatsapp(mobile);
                        }}
                        className="text-[11px] text-amber-800 font-bold hover:underline cursor-pointer"
                      >
                        Same as Mobile
                      </button>
                    }
                  />
                </div>

                <div className="space-y-1 pt-1">
                  <label className="font-bold text-stone-800 flex items-center gap-1.5">
                    <Flame className="size-4 text-amber-800" />
                    <span>Select Participant's Gotra *</span>
                  </label>
                  <select
                    disabled={dontKnowGotra}
                    value={dontKnowGotra ? "Kashyapa" : gotra}
                    onChange={(e) => {
                      userEditedGotraRef.current = true;
                      setGotra(e.target.value);
                    }}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-medium focus:bg-white focus:border-amber-500 focus:outline-none disabled:bg-stone-100 cursor-pointer"
                  >
                    {gotra && !CHECKOUT_GOTRA_OPTIONS.includes(gotra) && (
                      <option value={gotra}>{gotra}</option>
                    )}
                    {CHECKOUT_GOTRA_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === "Kashyapa" ? "Kashyapa (Default / Universal Gotra)" : opt}
                      </option>
                    ))}
                  </select>

                  <label className="flex items-center gap-2 mt-1.5 text-stone-600 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dontKnowGotra}
                      onChange={(e) => {
                        userEditedGotraRef.current = true;
                        setDontKnowGotra(e.target.checked);
                        if (e.target.checked) setGotra("Kashyapa");
                      }}
                      className="rounded border-stone-300 text-amber-800 size-4"
                    />
                    <span className="flex items-center gap-1">
                      <Info className="size-3.5 text-amber-800" />
                      I do not know gotra
                    </span>
                  </label>
                </div>

                {/* Sacred Sankalpa Section */}
                <div className="space-y-2 pt-1">
                  <label className="font-bold text-stone-800 flex items-center gap-1.5">
                    <Sparkles className="size-4 text-amber-600" />
                    <span>Sacred Sankalpa / Prayer Purpose *</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "🌸 Family Health & Well-being",
                      "💼 Career & Business Success",
                      "💍 Marriage & Family Harmony",
                      "👶 Child Health & Education",
                      "🕉️ Spiritual Peace & Prosperity",
                      "✍️ Custom Prayer",
                    ].map((intention) => {
                      const isSelected = intention === "✍️ Custom Prayer"
                        ? !!customSankalp
                        : (sankalp === intention && !customSankalp);
                      return (
                        <button
                          key={intention}
                          type="button"
                          onClick={() => {
                            if (intention === "✍️ Custom Prayer") {
                              setCustomSankalp("Special gotra prayer for my family");
                            } else {
                              setSankalp(intention);
                              setCustomSankalp("");
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${isSelected
                            ? "bg-amber-900 text-white border-amber-900 shadow-xs"
                            : "bg-white text-stone-700 border-stone-200 hover:border-amber-300 hover:bg-amber-50/50"
                            }`}
                        >
                          {intention}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={customSankalp || sankalp}
                    onChange={(e) => {
                      setCustomSankalp(e.target.value);
                      setSankalp(e.target.value);
                    }}
                    placeholder="Enter your personal prayer / wish for Panditji to recite during sankalpa *"
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-medium focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1 pt-1">
                  <label className="font-bold text-stone-800 block">
                    Participating Member Names (For Panditji Recitation)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Ramesh Deshmukh, Priya Deshmukh, Rohan Deshmukh (Optional)"
                    value={participatingMembers}
                    onChange={(e) => setParticipatingMembers(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-300 text-xs font-medium focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Aashirwad Box Toggle & Address */}
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-amber-950 flex flex-wrap items-center gap-1.5">
                        <Package className="size-4 text-amber-800" />
                        <span>Would you like to receive the Aashirwad box?</span>

                      </h4>

                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setWantAashirwadBox("yes")}
                        className={`px-4 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${wantAashirwadBox === "yes"
                          ? "bg-amber-800 text-white shadow-md"
                          : "bg-white text-stone-700 border border-stone-300 hover:border-amber-400"
                          }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setWantAashirwadBox("no")}
                        className={`px-5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${wantAashirwadBox === "no"
                          ? "bg-stone-800 text-white shadow-md"
                          : "bg-white text-stone-700 border border-stone-300 hover:border-stone-400"
                          }`}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  {wantAashirwadBox === "yes" && (
                    <div className="space-y-2 pt-2 border-t border-amber-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block">
                        Delivery Address (Compulsory)
                      </span>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Pincode *"
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="City *"
                          value={cityName}
                          onChange={(e) => setCityName(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="State *"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="House No / Building *"
                          value={houseNo}
                          onChange={(e) => setHouseNo(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Road / Area *"
                          value={roadArea}
                          onChange={(e) => setRoadArea(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                        />
                      </div>

                      <input
                        type="text"
                        required
                        placeholder="Landmark *"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-stone-300 text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-3xl bg-[#3C0F1A] text-white flex items-center justify-between shadow-xl gap-3">
                  <div>
                    <span className="text-[9px] text-amber-200 uppercase block font-semibold">Total Dakshina</span>
                    <span className="font-serif text-3xl font-bold text-[var(--gold)]">
                      ₹{totalAmount}
                    </span>
                    {aashirwadBoxTotal > 0 && (
                      <span className="block text-[10px] text-amber-200/90 mt-0.5">
                        Includes Aashirwad Box (+₹{AASHIRWAD_BOX_PRICE})
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="py-3 px-8 rounded-2xl bg-gradient-to-r from-[var(--gold)] via-amber-300 to-[var(--gold)] text-stone-950 font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Proceed to Book</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      ) : (
        /* Success State */
        <div className="rounded-3xl border-2 border-emerald-400 bg-white p-8 text-center space-y-5 shadow-2xl max-w-lg mx-auto">
          <div className="size-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-2 border-emerald-300 shadow-sm">
            <CheckCircle2 className="size-8" />
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 block bg-emerald-50 py-1 px-3 rounded-full border border-emerald-200 inline-block">
              ॥ श्री अंबाबाई महालक्ष्मी प्रसन्न ॥
            </span>
            <h2 className="font-serif text-2xl font-bold text-stone-900">
              Puja Booking Confirmed!
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              Devotee <strong className="text-stone-900">{name}</strong>, your seva{" "}
              <strong className="text-amber-900">{selectedPuja.title}</strong> has been successfully booked for{" "}
              <strong className="text-stone-900">{formatReadableDate(selectedDate)}</strong>.
            </p>
          </div>

          {bookingRef && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300/80 flex items-center justify-between gap-3 text-left">
              <div>
                <span className="text-[10px] uppercase font-bold text-stone-500 block">Booking Reference ID</span>
                <span className="font-mono text-sm font-bold text-amber-950">{bookingRef}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(bookingRef);
                  toast.success("Booking Reference copied!");
                }}
                className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-[11px] hover:bg-amber-100 cursor-pointer transition-colors shadow-2xs"
              >
                Copy ID
              </button>
            </div>
          )}

          <div className="flex items-center justify-center pt-2">
            <Link
              href="/bookings"
              className="w-full sm:w-auto py-3 px-6 rounded-xl bg-gradient-to-r from-[#4A1521] via-[#5C1A29] to-[#3B0E19] text-white text-xs font-bold shadow-md hover:brightness-105 transition-all text-center"
            >
              View My Puja Bookings
            </Link>
          </div>
        </div>
      )}

      {/* CONFIRMATION POPUP MODAL */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirmModal(false)}
              className="fixed inset-0 bg-stone-950/80 backdrop-blur-md"
            />

            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className="relative w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border-2 border-amber-300 bg-[#FAF8F5] text-stone-800 shadow-2xl z-10"
            >
              {/* Fixed Modal Header */}
              <div className="shrink-0 p-5 bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] text-white text-center relative border-b border-[var(--gold)]/30">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  aria-label="Close confirmation modal"
                  className="absolute top-4 right-4 size-7 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition-colors z-20 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--gold)] bg-[var(--gold)]/15 px-2.5 py-0.5 rounded-full border border-[var(--gold)]/30 inline-block mb-1">
                  ॥ श्री महालक्ष्मी प्रसन्न ॥
                </span>
                <h3 className="font-serif text-xl font-bold text-white leading-tight">
                  Review &amp; Confirm Seva Booking
                </h3>
              </div>

              {/* Scrollable Modal Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4 text-xs [scrollbar-width:thin] [scrollbar-color:rgba(120,53,15,0.3)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-900/30 hover:[&::-webkit-scrollbar-thumb]:bg-amber-900/50">
                <div className="rounded-xl border border-amber-200 bg-white p-3.5 flex items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedPuja.image || "/assets/default-service.jpg"}
                      onError={(e) => { (e.target as HTMLImageElement).src = "/assets/default-service.jpg"; }}
                      alt={selectedPuja.title}
                      className="size-14 rounded-xl object-cover shrink-0 border border-amber-200"
                    />
                    <div>
                      <h4 className="font-serif text-sm font-bold text-stone-900">{selectedPuja.title}</h4>
                      <p className="text-[11px] text-stone-500">Date: {formatReadableDate(selectedDate)}</p>
                    </div>
                  </div>
                  <span className="font-serif text-lg font-bold text-amber-900">₹{selectedPuja.price}</span>
                </div>

                {Object.keys(selectedAddons).length > 0 && (
                  <div className="rounded-xl border border-amber-300/80 bg-amber-50/60 p-3.5 space-y-2">
                    <span className="font-bold text-amber-950 block">Selected Add-on Offerings:</span>
                    <div className="space-y-1">
                      {allOfferings.filter((a: any) => selectedAddons[a.id]).map((a: any) => (
                        <div key={a.id} className="flex justify-between items-center text-[11px] text-stone-700">
                          <span className="font-medium">• {a.title} ({a.category || "Offering"})</span>
                          <span className="font-bold text-amber-900">+₹{a.price}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2">
                  <span className="font-bold text-stone-800 block">Devotee &amp; Ritual Details:</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-700">
                    <div>Name: <strong>{name}</strong></div>
                    <div>Phone: <strong>{mobileCountry.dialCode} {mobile}</strong></div>
                    <div>WhatsApp: <strong>{whatsappCountry.dialCode} {whatsapp}</strong></div>
                    <div>Gotra: <strong>{dontKnowGotra ? "Kashyapa" : (gotra || "Kashyapa")}</strong></div>
                    <div className="col-span-2 bg-amber-50 p-2 rounded-lg border border-amber-200 text-amber-950">
                      Sankalpa: <strong>&ldquo;{customSankalp || sankalp}&rdquo;</strong>
                    </div>
                    <div className="col-span-2 text-stone-600">
                      Names for Chanting: <strong>{participatingMembers.trim() || "Not Provided"}</strong>
                    </div>
                  </div>
                </div>

                {wantAashirwadBox === "yes" && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-stone-800 space-y-1">
                    <div className="flex items-center justify-between font-bold text-amber-950">
                      <span>Aashirwad Box (Ganga Jal &amp; Sacred Tirth)</span>
                      <span>+₹{AASHIRWAD_BOX_PRICE}</span>
                    </div>
                    <div>
                      <strong>Delivery Address:</strong> {houseNo}, {roadArea}, {landmark ? `${landmark}, ` : ""}{cityName}, {stateName} - {pincode}
                    </div>
                  </div>
                )}
              </div>

              {/* Fixed Modal Footer */}
              <div className="shrink-0 border-t border-amber-200/80 bg-white/95 px-5 py-4 space-y-2.5">
                <div className="p-4 rounded-xl bg-[#3C0F1A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div>
                    <span className="text-[9px] text-amber-200 uppercase tracking-wider block font-semibold">
                      Total Dakshina
                    </span>
                    <span className="font-serif text-2xl font-bold text-[var(--gold)]">
                      ₹{totalAmount}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={() => setShowConfirmModal(false)}
                      className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={handleFinalSubmitAndPay}
                      className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--gold)] via-amber-300 to-[var(--gold)] text-stone-950 font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isPaying ? (
                        <>
                          <Loader2 className="size-4 animate-spin text-stone-950 shrink-0" />
                          <span>Opening Razorpay Gateway...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="size-4 text-emerald-800 shrink-0" />
                          <span>Pay ₹{totalAmount} via Razorpay</span>
                          <ArrowRight className="size-4 shrink-0" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] text-stone-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <Lock className="size-3 shrink-0" />
                    <span>100% Secured via Razorpay</span>
                  </span>
                  <span>•</span>
                  <span>UPI (GPay / PhonePe / Paytm)</span>
                  <span>•</span>
                  <span>Cards</span>
                  <span>•</span>
                  <span>NetBanking</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="flex-1 flex flex-col">
      {/* Matching PageHero Skeleton Banner (clears fixed Navbar) */}
      <section className="relative pt-24 pb-8 md:pt-28 md:pb-10 bg-gradient-to-r from-[#2A0C14] via-[#3C0F1A] to-[#1F070E] border-b-2 border-[var(--gold)]/40 shadow-xl overflow-hidden">
        <div className="container-temple max-w-6xl mx-auto px-4 sm:px-6 animate-pulse">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-3">
              {/* Breadcrumb */}
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-14 rounded bg-amber-200/20" />
                <div className="h-3.5 w-3 rounded bg-amber-200/15" />
                <div className="h-3.5 w-40 rounded bg-amber-300/30" />
              </div>
              {/* Page Title */}
              <div className="h-8 sm:h-9 w-72 sm:w-96 rounded-xl bg-white/15" />
              {/* Description */}
              <div className="h-4 w-64 sm:w-[440px] rounded bg-amber-100/15" />
            </div>
            {/* Right Badge Pill */}
            <div className="hidden md:block h-9 w-44 rounded-2xl bg-amber-300/15 border border-amber-300/30 shrink-0" />
          </div>
        </div>
      </section>

      {/* Main Content Skeleton matching CheckoutForm Step 1 */}
      <main className="flex-1 py-10 px-3 sm:px-6">
        <div className="container-temple max-w-6xl mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          {/* Sleek Floating 2-Step Wizard Bar */}
          <div className="bg-white rounded-2xl p-2 border border-amber-300/80 shadow-sm flex items-center justify-between gap-2 max-w-xl mx-auto">
            <div className="flex-1 h-10 rounded-xl bg-[#3C0F1A]/90 flex items-center justify-center gap-2 px-4">
              <div className="size-5 rounded-full bg-amber-300/70" />
              <div className="h-3 w-28 rounded bg-white/30" />
            </div>
            <div className="flex-1 h-10 rounded-xl bg-stone-100 flex items-center justify-center gap-2 px-4">
              <div className="size-5 rounded-full bg-amber-200" />
              <div className="h-3 w-28 rounded bg-stone-300" />
            </div>
          </div>

          {/* Two-Column Layout: Left Chadhava/Naivadya + Right Summary & Calendar */}
          <div className="grid lg:grid-cols-[1fr_400px] gap-6 items-start">
            {/* Left Side: Chadhava & Naivadya Offerings Card */}
            <div className="rounded-3xl border border-amber-300/80 bg-white p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 gap-3">
                <div className="flex items-center gap-2.5 flex-1">
                  <div className="size-5 rounded-md bg-amber-200 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-5 w-56 sm:w-72 rounded-lg bg-stone-200" />
                    <div className="h-3 w-48 sm:w-64 rounded bg-stone-100" />
                  </div>
                </div>
                <div className="h-6 w-20 rounded-full bg-amber-100 border border-amber-200 shrink-0" />
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-2">
                <div className="h-7 w-24 rounded-xl bg-amber-800/30" />
                <div className="h-7 w-20 rounded-xl bg-stone-100" />
                <div className="h-7 w-20 rounded-xl bg-stone-100" />
              </div>

              {/* Offering Item Rows */}
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border border-stone-200 bg-white flex items-center gap-3.5"
                  >
                    <div className="size-14 rounded-xl bg-stone-200 shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="h-3.5 w-32 sm:w-44 rounded bg-stone-200" />
                          <div className="h-4 w-14 rounded-md bg-amber-100" />
                        </div>
                        <div className="h-3.5 w-12 rounded bg-amber-200 shrink-0" />
                      </div>
                      <div className="h-3 w-5/6 rounded bg-stone-100" />
                    </div>
                    <div className="size-6 rounded-xl bg-stone-100 border border-stone-200 shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Side: Puja Summary Card + Total Action Bar */}
            <div className="space-y-4">
              <div className="rounded-3xl border border-amber-300/80 bg-white shadow-md overflow-hidden">
                {/* Maroon Banner Header */}
                <div className="p-4 bg-gradient-to-r from-[#3C0F1A] via-[#5C1A29] to-[#2B0A12] flex items-center justify-between border-b border-[var(--gold)]/30">
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-16 rounded bg-amber-300/40" />
                    <div className="h-5 w-40 rounded-lg bg-white/25" />
                  </div>
                  <div className="space-y-1.5 text-right">
                    <div className="h-2.5 w-12 rounded bg-amber-200/30 ml-auto" />
                    <div className="h-6 w-16 rounded-lg bg-amber-300/45 ml-auto" />
                  </div>
                </div>

                {/* Summary Info & Visual Calendar */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="size-16 rounded-xl bg-stone-200 border border-amber-200 shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3.5 w-3/4 rounded bg-stone-200" />
                      <div className="h-3 w-1/2 rounded bg-stone-100" />
                    </div>
                  </div>

                  {/* Date Selector Box */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="h-3.5 w-32 rounded bg-amber-900/20" />
                      <div className="h-5 w-24 rounded-lg bg-white border border-amber-200" />
                    </div>
                    <div className="h-9 w-full rounded-xl bg-white border border-amber-300" />
                    <div className="flex gap-1.5 pt-0.5">
                      <div className="h-6 w-24 rounded-lg bg-white border border-amber-200" />
                      <div className="h-6 w-28 rounded-lg bg-white border border-amber-200" />
                      <div className="h-6 w-20 rounded-lg bg-white border border-amber-200" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Dakshina Bar */}
              <div className="p-4 rounded-3xl bg-[#3C0F1A] flex items-center justify-between shadow-lg border border-amber-300/40">
                <div className="space-y-1.5">
                  <div className="h-2.5 w-20 rounded bg-amber-200/35" />
                  <div className="h-7 w-20 rounded-lg bg-amber-300/50" />
                </div>
                <div className="h-10 w-40 rounded-2xl bg-amber-300/80" />
              </div>
            </div>
          </div>

          {/* Bottom Interactive Tabs Card */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex overflow-x-auto border-b border-stone-200 pb-2 gap-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className={`h-9 w-24 rounded-xl shrink-0 ${i === 1 ? "bg-amber-900/30" : "bg-stone-100"
                    }`}
                />
              ))}
            </div>
            <div className="space-y-3">
              <div className="h-5 w-48 rounded bg-stone-200" />
              <div className="h-3.5 w-full rounded bg-stone-100" />
              <div className="h-3.5 w-4/5 rounded bg-stone-100" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-amber-50 border border-amber-200" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const pujaId = searchParams.get("puja") || "";

  const { data: dbService, isLoading, isError } = useQuery({
    queryKey: ["service", pujaId],
    queryFn: () => serviceApi.getService(pujaId),
    enabled: !!pujaId,
  });

  if (isLoading && pujaId) {
    return <CheckoutSkeleton />;
  }

  if (!pujaId || isError || !dbService) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-4 text-center space-y-3">
        <span className="text-5xl block">🕉️</span>
        <h2 className="text-xl font-bold text-stone-900">Seva Offering Not Found</h2>
        <p className="text-stone-600 max-w-md text-xs">
          The seva offering you are looking for is either unavailable or no longer active. Please choose from our available offerings.
        </p>
        <Link
          href="/rituals"
          className="mt-2 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#3C0F1A] text-amber-100 font-semibold text-xs hover:bg-[#4D1624] transition-all shadow-md"
        >
          View Available Offerings
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Clean & Standard PageHero */}
      <PageHero
        breadcrumb={`Seva Checkout / ${dbService.title}`}
        badge="Secure Online Booking"
        title="Complete Your"
        titleGold={`${dbService.title} (₹${dbService.price})`}
        description={`Customize your optional add-ons, pick an auspicious date, and submit devotee Gotra details.`}
      />

      <main className="flex-1 py-10 px-3 sm:px-6">
        <CheckoutForm dbService={dbService} />
      </main>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-stone-900">
      <Navbar />
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent />
      </Suspense>
      <Footer />
    </div>
  );
}

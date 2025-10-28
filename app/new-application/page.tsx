"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

const formSchema = z.object({
  organizationName: z.string().min(2, "Organization name must be at least 2 characters"),
  contactPerson: z.string().min(2, "Contact person name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
  organizationAddress: z.string().min(10, "Please provide a complete address"),
})

type FormData = z.infer<typeof formSchema>

const STEPS = [
  { id: 1, title: "Organization Info", fields: ["organizationName"] },
  { id: 2, title: "Contact Details", fields: ["contactPerson", "email", "phone"] },
  { id: 3, title: "Address", fields: ["organizationAddress"] },
]

export default function NewApplication() {
  const [currentStep, setCurrentStep] = useState(1)
  const [isClient, setIsClient] = useState(false)
  const [applicationId, setApplicationId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    watch,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
  })

  useEffect(() => {
    setIsClient(true)

    // Load saved draft from localStorage if exists
    if (typeof window !== "undefined") {
      const savedDraft = localStorage.getItem("bingoLicenseDraft")
      if (savedDraft) {
        try {
          const draftData = JSON.parse(savedDraft)
          Object.keys(draftData).forEach((key) => {
            setValue(key as keyof FormData, draftData[key])
          })
          toast.info("Draft loaded from previous session")
        } catch (error) {
          console.error("[v0] Error loading draft:", error)
        }
      }
    }
  }, [setValue])

  const formValues = watch()
  useEffect(() => {
    if (isClient && typeof window !== "undefined") {
      const timeoutId = setTimeout(() => {
        localStorage.setItem("bingoLicenseDraft", JSON.stringify(formValues))
      }, 1000)
      return () => clearTimeout(timeoutId)
    }
  }, [formValues, isClient])

  const generateApplicationId = () => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000)
    return `BL-${timestamp}-${random}`
  }

  const handleNext = async () => {
    const currentStepFields = STEPS[currentStep - 1].fields as (keyof FormData)[]
    const isValid = await trigger(currentStepFields)

    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length))
    } else {
      toast.error("Please fix the errors before proceeding")
    }
  }

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }

  const onSubmit = (data: FormData) => {
    if (!isClient || typeof window === "undefined") return

    const appId = generateApplicationId()
    const applicationData = {
      ...data,
      applicationId: appId,
      status: "Pending",
      submittedAt: new Date().toISOString(),
    }

    // Save to localStorage
    const existingApplications = localStorage.getItem("bingoLicenseApplications")
    const applications = existingApplications ? JSON.parse(existingApplications) : []
    applications.push(applicationData)
    localStorage.setItem("bingoLicenseApplications", JSON.stringify(applications))

    // Clear draft
    localStorage.removeItem("bingoLicenseDraft")

    setApplicationId(appId)
    toast.success("Application submitted successfully!")
  }

  if (!isClient) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-300">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (applicationId) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="bg-white dark:bg-gray-800 border-0 shadow-lg">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <CheckCircle2 className="w-16 h-16 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-gray-900 dark:text-white">
                Application Submitted Successfully!
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-300">
                Your bingo license application has been received
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Your Application ID:</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{applicationId}</p>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Please save this Application ID to track your application status.
              </p>
              <div className="flex gap-4">
                <Button
                  onClick={() => {
                    setApplicationId(null)
                    setCurrentStep(1)
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Submit Another Application
                </Button>
                <Button onClick={() => (window.location.href = "/track-application")} className="flex-1">
                  Track Application
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Bingo License Application</h1>
          <p className="text-gray-600 dark:text-gray-300">Complete the form below to apply for a bingo license</p>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-colors",
                      currentStep >= step.id
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400",
                    )}
                  >
                    {step.id}
                  </div>
                  <p
                    className={cn(
                      "text-xs mt-2 text-center",
                      currentStep >= step.id
                        ? "text-blue-600 dark:text-blue-400 font-medium"
                        : "text-gray-500 dark:text-gray-400",
                    )}
                  >
                    {step.title}
                  </p>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "h-1 flex-1 mx-2 transition-colors",
                      currentStep > step.id ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-700",
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <Card className="bg-white dark:bg-gray-800 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">{STEPS[currentStep - 1].title}</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-300">
              Step {currentStep} of {STEPS.length}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="organizationName" className="text-gray-900 dark:text-white">
                      Organization Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="organizationName"
                      {...register("organizationName")}
                      placeholder="Enter organization name"
                      className="mt-1"
                    />
                    {errors.organizationName && (
                      <p className="text-sm text-red-500 mt-1">{errors.organizationName.message}</p>
                    )}
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="contactPerson" className="text-gray-900 dark:text-white">
                      Contact Person <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="contactPerson"
                      {...register("contactPerson")}
                      placeholder="Enter contact person name"
                      className="mt-1"
                    />
                    {errors.contactPerson && (
                      <p className="text-sm text-red-500 mt-1">{errors.contactPerson.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="email" className="text-gray-900 dark:text-white">
                      Email Address <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      {...register("email")}
                      placeholder="contact@example.com"
                      className="mt-1"
                    />
                    {errors.email && <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>}
                  </div>

                  <div>
                    <Label htmlFor="phone" className="text-gray-900 dark:text-white">
                      Phone Number <span className="text-red-500">*</span>
                    </Label>
                    <Input id="phone" type="tel" {...register("phone")} placeholder="1234567890" className="mt-1" />
                    {errors.phone && <p className="text-sm text-red-500 mt-1">{errors.phone.message}</p>}
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="organizationAddress" className="text-gray-900 dark:text-white">
                      Organization Address <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="organizationAddress"
                      {...register("organizationAddress")}
                      placeholder="Enter complete address including street, city, state, and ZIP code"
                      className="mt-1 min-h-32"
                    />
                    {errors.organizationAddress && (
                      <p className="text-sm text-red-500 mt-1">{errors.organizationAddress.message}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
                <Button type="button" variant="outline" onClick={handlePrevious} disabled={currentStep === 1}>
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>

                {currentStep < STEPS.length ? (
                  <Button type="button" onClick={handleNext}>
                    Next
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button type="submit">
                    Submit Application
                    <CheckCircle2 className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <p className="text-sm text-gray-500 dark:text-gray-400 text-center mt-4">
          Your progress is automatically saved
        </p>
      </div>
    </div>
  )
}

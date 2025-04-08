import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { CoupleOnboarding } from "@/lib/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { coupleOnboardingSchema } from "@/lib/types";
import { 
  Card, 
  CardContent, 
  CardFooter, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  ArrowRight, 
  Calendar, 
  Clock, 
  Heart, 
  MapPin, 
  Music, 
  User 
} from "lucide-react";

export default function CoupleOnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Partial<CoupleOnboarding>>({});
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Setup form with step-specific validation
  const getStepValidationSchema = (step: number) => {
    switch (step) {
      case 1:
        // Only validate partner information in step 1
        return coupleOnboardingSchema.pick({
          partner1Name: true,
          partner1Email: true,
          partner2Name: true,
          partner2Email: true,
          partner1Phone: true,
          partner1Address: true,
          partner2Phone: true,
          partner2Address: true,
        });
      case 2:
        // Only validate wedding details in step 2
        return coupleOnboardingSchema.pick({
          weddingDate: true,
          weddingTime: true,
          location: true,
          officiant: true,
          route: true,
        });
      case 3:
        // Preferences in step 3
        return coupleOnboardingSchema.pick({
          music: true,
          flowers: true,
          bells: true,
          receptionAtVenue: true,
          notes: true,
        });
      case 4:
        // Account creation in step 4
        return coupleOnboardingSchema.pick({
          username: true,
          password: true,
          email: true,
          fullName: true,
        });
      case 5:
        // Final review - validate everything
        return coupleOnboardingSchema;
      default:
        return coupleOnboardingSchema;
    }
  };

  // Use the current step's validation schema
  const form = useForm<CoupleOnboarding>({
    resolver: zodResolver(getStepValidationSchema(currentStep)),
    defaultValues: {
      partner1Name: "",
      partner1Email: "",
      partner2Name: "",
      partner2Email: "",
      weddingDate: new Date(),
      weddingTime: "",
      location: "",
      route: "residency",
      music: "",
      flowers: false,
      bells: false,
      receptionAtVenue: false,
      username: "",
      password: "",
      email: "",
      fullName: "",
    },
    mode: "onChange", // Validate on change for better user experience
  });
  
  // Steps configuration
  const steps = [
    { id: 1, title: "Personal Information" },
    { id: 2, title: "Wedding Details" },
    { id: 3, title: "Preferences" },
    { id: 4, title: "Account Creation" },
    { id: 5, title: "Review & Submit" },
  ];
  
  // Update validation schema when step changes
  useEffect(() => {
    // Update the resolver with the current step's validation schema
    form.clearErrors();
    // Keep the current values when moving between steps
    const currentValues = form.getValues();
    form.reset(currentValues, {
      keepValues: true,
      keepErrors: false,
      keepDirty: true,
      keepIsSubmitted: false,
      keepTouched: false,
      keepDefaultValues: true,
      keepIsValid: false,
    });
  }, [currentStep]);

  // Handle form submission for each step
  const handleStepSubmit = async (data: Partial<CoupleOnboarding>) => {
    try {
      console.log("Step data:", data);
      // Update the form data
      const updatedFormData = { ...formData, ...data };
      setFormData(updatedFormData);
      
      // Move to the next step if not on the last step
      if (currentStep < steps.length) {
        setCurrentStep(currentStep + 1);
      } else {
        // Submit the complete form data
        await submitOnboarding(updatedFormData as CoupleOnboarding);
      }
    } catch (error) {
      console.error("Step submission error:", error);
      toast({
        title: "Error",
        description: "There was a problem with the form. Please check your inputs and try again.",
        variant: "destructive",
      });
    }
  };
  
  // Submit the onboarding data to the server
  const submitOnboarding = async (data: CoupleOnboarding) => {
    try {
      // Format date for API
      const formattedData = {
        ...data,
        weddingDate: data.weddingDate.toISOString().split('T')[0],
      };
      
      // Make API request
      const response = await apiRequest("POST", "/api/onboarding", formattedData);
      const result = await response.json();
      
      // Show success message
      toast({
        title: "Registration Complete",
        description: "Your wedding has been registered successfully. You can now login.",
      });
      
      // Redirect to login page
      setLocation("/login");
    } catch (error) {
      console.error("Onboarding error:", error);
      throw error;
    }
  };
  
  // Go back to previous step
  const goToPrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-serif mb-2">Wedding Registration</CardTitle>
          <CardDescription>
            Complete the form below to register your wedding with our church.
          </CardDescription>
          
          {/* Step Indicator */}
          <div className="mt-6">
            <div className="flex justify-center items-center space-x-2">
              {steps.map((step) => (
                <div key={step.id} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    currentStep === step.id
                      ? "bg-primary-600 text-white"
                      : currentStep > step.id
                      ? "bg-primary-100 text-primary-600"
                      : "bg-gray-100 text-gray-400"
                  }`}>
                    {currentStep > step.id ? (
                      "✓"
                    ) : (
                      step.id
                    )}
                  </div>
                  {step.id < steps.length && (
                    <div className={`w-12 h-1 ${
                      currentStep > step.id ? "bg-primary-200" : "bg-gray-200"
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-2 text-sm font-medium text-gray-700">
              {steps.find((step) => step.id === currentStep)?.title}
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleStepSubmit)}>
              {/* Step 1: Personal Information */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <h3 className="font-medium text-lg flex items-center">
                        <User className="h-5 w-5 mr-2 text-primary-500" />
                        Partner 1 Information
                      </h3>
                      
                      <FormField
                        control={form.control}
                        name="partner1Name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., John Smith" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner1Email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="e.g., john@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner1Phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone (optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., +44 123 456 7890" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner1Address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address (optional)</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Enter address" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="font-medium text-lg flex items-center">
                        <User className="h-5 w-5 mr-2 text-primary-500" />
                        Partner 2 Information
                      </h3>
                      
                      <FormField
                        control={form.control}
                        name="partner2Name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Jane Smith" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner2Email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="e.g., jane@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner2Phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone (optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., +44 123 456 7890" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="partner2Address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address (optional)</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Enter address" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
              
              {/* Step 2: Wedding Details */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="font-medium text-lg flex items-center">
                        <Calendar className="h-5 w-5 mr-2 text-primary-500" />
                        Date & Time
                      </h3>
                      
                      <FormField
                        control={form.control}
                        name="weddingDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Wedding Date</FormLabel>
                            <FormControl>
                              <Input 
                                type="date" 
                                value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : ''} 
                                onChange={(e) => field.onChange(new Date(e.target.value))} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="weddingTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Wedding Time</FormLabel>
                            <FormControl>
                              <div className="flex items-center">
                                <Clock className="h-4 w-4 mr-2 text-gray-400" />
                                <Input type="time" {...field} />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="font-medium text-lg flex items-center">
                        <MapPin className="h-5 w-5 mr-2 text-primary-500" />
                        Location & Route
                      </h3>
                      
                      <FormField
                        control={form.control}
                        name="location"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Wedding Location</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a location" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="St. Mary's Church, London">St. Mary's Church, London</SelectItem>
                                  <SelectItem value="St. Paul's Cathedral, London">St. Paul's Cathedral, London</SelectItem>
                                  <SelectItem value="St. James Church, London">St. James Church, London</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="officiant"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Preferred Officiant (optional)</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select an officiant" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Rev. John Smith">Rev. John Smith</SelectItem>
                                  <SelectItem value="Rev. Sarah Johnson">Rev. Sarah Johnson</SelectItem>
                                  <SelectItem value="Rev. Michael Brown">Rev. Michael Brown</SelectItem>
                                  <SelectItem value="No preference">No preference</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="route"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel>Wedding Route</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="flex flex-col space-y-2"
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="residency" id="residency" />
                                  <label htmlFor="residency" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Residency Route
                                  </label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="banns" id="banns" />
                                  <label htmlFor="banns" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Banns Route
                                  </label>
                                </div>
                              </RadioGroup>
                            </FormControl>
                            <p className="text-sm text-gray-500">
                              Residency requires proof of residence. Banns requires public announcements before the ceremony.
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
              
              {/* Step 3: Preferences */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <h3 className="font-medium text-lg flex items-center">
                    <Heart className="h-5 w-5 mr-2 text-primary-500" />
                    Wedding Preferences
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="music"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center">
                              <Music className="h-4 w-4 mr-2 text-gray-400" />
                              Music Preferences
                            </FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select music options" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Organist">Organist</SelectItem>
                                  <SelectItem value="Organist + Choir">Organist + Choir</SelectItem>
                                  <SelectItem value="Own Music/Musicians">Own Music/Musicians</SelectItem>
                                  <SelectItem value="No music">No music</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Additional Notes (optional)</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Any other information you'd like to share about your wedding preferences" 
                                className="min-h-[100px]"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="flowers"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                            <FormControl>
                              <Checkbox 
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Flowers</FormLabel>
                              <p className="text-sm text-gray-500">
                                Do you plan to have flowers at the ceremony?
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="bells"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                            <FormControl>
                              <Checkbox 
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Bells</FormLabel>
                              <p className="text-sm text-gray-500">
                                Would you like bells to be rung during your ceremony?
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="receptionAtVenue"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                            <FormControl>
                              <Checkbox 
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Reception at Venue</FormLabel>
                              <p className="text-sm text-gray-500">
                                Are you planning to have your reception at our venue?
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
              
              {/* Step 4: Account Creation */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <h3 className="font-medium text-lg flex items-center">
                    <User className="h-5 w-5 mr-2 text-primary-500" />
                    Create Your Account
                  </h3>
                  <p className="text-sm text-gray-500">
                    Create an account to manage your wedding details and communicate with us.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name (for login)</FormLabel>
                          <FormControl>
                            <Input placeholder="Your full name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email (for login)</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="Your email address" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="Choose a username" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Choose a secure password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="terms" />
                      <label
                        htmlFor="terms"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        I agree to the terms and conditions
                      </label>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Step 5: Review & Submit */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <h3 className="font-medium text-lg">Review Your Information</h3>
                  <p className="text-sm text-gray-500">
                    Please review all information before submitting your wedding registration.
                  </p>
                  
                  <Tabs defaultValue="couple" className="mt-6">
                    <TabsList className="grid grid-cols-4 mb-6">
                      <TabsTrigger value="couple">Couple</TabsTrigger>
                      <TabsTrigger value="wedding">Wedding</TabsTrigger>
                      <TabsTrigger value="preferences">Preferences</TabsTrigger>
                      <TabsTrigger value="account">Account</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="couple" className="p-4 border rounded-md">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <h4 className="font-medium">Partner 1</h4>
                          <p className="text-sm"><strong>Name:</strong> {form.getValues("partner1Name")}</p>
                          <p className="text-sm"><strong>Email:</strong> {form.getValues("partner1Email")}</p>
                          <p className="text-sm"><strong>Phone:</strong> {form.getValues("partner1Phone") || "Not provided"}</p>
                          <p className="text-sm"><strong>Address:</strong> {form.getValues("partner1Address") || "Not provided"}</p>
                        </div>
                        
                        <div className="space-y-2">
                          <h4 className="font-medium">Partner 2</h4>
                          <p className="text-sm"><strong>Name:</strong> {form.getValues("partner2Name")}</p>
                          <p className="text-sm"><strong>Email:</strong> {form.getValues("partner2Email")}</p>
                          <p className="text-sm"><strong>Phone:</strong> {form.getValues("partner2Phone") || "Not provided"}</p>
                          <p className="text-sm"><strong>Address:</strong> {form.getValues("partner2Address") || "Not provided"}</p>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="wedding" className="p-4 border rounded-md">
                      <div className="space-y-2">
                        <p className="text-sm">
                          <strong>Date:</strong> {form.getValues("weddingDate")?.toLocaleDateString()}
                        </p>
                        <p className="text-sm">
                          <strong>Time:</strong> {form.getValues("weddingTime")}
                        </p>
                        <p className="text-sm">
                          <strong>Location:</strong> {form.getValues("location")}
                        </p>
                        <p className="text-sm">
                          <strong>Officiant:</strong> {form.getValues("officiant") || "Not specified"}
                        </p>
                        <p className="text-sm">
                          <strong>Route:</strong> {form.getValues("route") === "residency" ? "Residency Route" : "Banns Route"}
                        </p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="preferences" className="p-4 border rounded-md">
                      <div className="space-y-2">
                        <p className="text-sm">
                          <strong>Music:</strong> {form.getValues("music") || "Not specified"}
                        </p>
                        <p className="text-sm">
                          <strong>Flowers:</strong> {form.getValues("flowers") ? "Yes" : "No"}
                        </p>
                        <p className="text-sm">
                          <strong>Bells:</strong> {form.getValues("bells") ? "Yes" : "No"}
                        </p>
                        <p className="text-sm">
                          <strong>Reception at Venue:</strong> {form.getValues("receptionAtVenue") ? "Yes" : "No"}
                        </p>
                        <p className="text-sm">
                          <strong>Additional Notes:</strong> {form.getValues("notes") || "None"}
                        </p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="account" className="p-4 border rounded-md">
                      <div className="space-y-2">
                        <p className="text-sm">
                          <strong>Full Name:</strong> {form.getValues("fullName")}
                        </p>
                        <p className="text-sm">
                          <strong>Email:</strong> {form.getValues("email")}
                        </p>
                        <p className="text-sm">
                          <strong>Username:</strong> {form.getValues("username")}
                        </p>
                        <p className="text-sm">
                          <strong>Password:</strong> ••••••••
                        </p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
              
              {/* Navigation Buttons */}
              <div className="mt-8 flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={goToPrevStep}
                  disabled={currentStep === 1}
                  className="flex items-center"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                
                <Button 
                  type="submit" 
                  className="flex items-center"
                  onClick={() => {
                    console.log("Button clicked, current form values:", form.getValues());
                    // For debugging validation issues
                    if (Object.keys(form.formState.errors).length > 0) {
                      console.error("Form validation errors:", form.formState.errors);
                    }
                  }}
                >
                  {currentStep < steps.length ? (
                    <>
                      Next
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  ) : (
                    "Submit Registration"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
        
        <CardFooter className="flex justify-center border-t pt-6">
          <p className="text-sm text-gray-500">
            Already have an account? <a href="/login" className="text-primary-600 hover:underline">Login here</a>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { WeddingTimeline } from "@/components/timeline/wedding-timeline";
import { DocumentList } from "@/components/documents/document-list";
import { DocumentUpload } from "@/components/documents/document-upload";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wedding, Couple, TimelineEvent } from "@/lib/types";
import { X, Mail, Calendar, FileText, Edit, Upload } from "lucide-react";

interface WeddingDetailsModalProps {
  wedding: Wedding & {
    couple?: Couple;
    timelineEvents?: TimelineEvent[];
  };
  isOpen: boolean;
  onClose: () => void;
}

export function WeddingDetailsModal({
  wedding,
  isOpen,
  onClose,
}: WeddingDetailsModalProps) {
  if (!wedding) return null;
  
  const weddingDate = new Date(wedding.weddingDate);
  const formattedDate = weddingDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  
  // Find the next timeline event that is pending
  const nextAction = wedding.timelineEvents?.find(
    (event) => event.status === "pending" || event.status === "current"
  );
  
  const nextActionDate = nextAction
    ? new Date(nextAction.eventDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "None";
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-6xl p-0">
        <div className="flex">
          {/* Left Column - Details */}
          <div className="w-2/3 border-r border-gray-200">
            {/* Header */}
            <div className="px-6 py-4 bg-primary-50 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-gray-900">
                  {wedding.couple
                    ? `${wedding.couple.partner1Name} & ${wedding.couple.partner2Name} Wedding`
                    : "Wedding Details"}
                </h3>
                <div className="flex items-center space-x-3">
                  <Button variant="ghost" size="icon">
                    <Mail className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Edit className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={onClose}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="overview">
              <div className="border-b border-gray-200">
                <TabsList className="px-6 -mb-px bg-transparent">
                  <TabsTrigger
                    value="overview"
                    className="border-b-2 border-transparent data-[state=active]:border-primary-500 rounded-none px-1 py-4"
                  >
                    Overview
                  </TabsTrigger>
                  <TabsTrigger
                    value="details"
                    className="ml-8 border-b-2 border-transparent data-[state=active]:border-primary-500 rounded-none px-1 py-4"
                  >
                    Details
                  </TabsTrigger>
                  <TabsTrigger
                    value="notes"
                    className="ml-8 border-b-2 border-transparent data-[state=active]:border-primary-500 rounded-none px-1 py-4"
                  >
                    Notes
                  </TabsTrigger>
                  <TabsTrigger
                    value="documents"
                    className="ml-8 border-b-2 border-transparent data-[state=active]:border-primary-500 rounded-none px-1 py-4"
                  >
                    Documents
                  </TabsTrigger>
                  <TabsTrigger
                    value="payments"
                    className="ml-8 border-b-2 border-transparent data-[state=active]:border-primary-500 rounded-none px-1 py-4"
                  >
                    Payments
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="overview" className="p-6">
                {/* Key Information */}
                <div className="mb-8">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">
                    Key Information
                  </h4>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Date & Time
                        </span>
                        <span className="text-base text-gray-900">
                          {formattedDate} at {wedding.weddingTime}
                        </span>
                      </div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Location
                        </span>
                        <span className="text-base text-gray-900">{wedding.location}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-500">
                          Officiant
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.officiant || "Not assigned"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Route
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.route.charAt(0).toUpperCase() + wedding.route.slice(1)} Route
                        </span>
                      </div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Status
                        </span>
                        <span className="inline-flex items-center text-base text-green-800">
                          <span className="h-2 w-2 rounded-full bg-green-600 mr-2"></span>
                          {wedding.status.charAt(0).toUpperCase() + wedding.status.slice(1)}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-500">
                          Next Action
                        </span>
                        <span className="text-base text-gray-900">
                          {nextAction ? `${nextAction.title} (${nextActionDate})` : "None"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Couple Information */}
                {wedding.couple && (
                  <div className="mb-8">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      Couple Information
                    </h4>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h5 className="font-medium text-gray-900 mb-2">Partner 1</h5>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Name</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner1Name}
                          </span>
                        </div>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Email</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner1Email}
                          </span>
                        </div>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Phone</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner1Phone || "Not provided"}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-500">
                            Address
                          </span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner1Address || "Not provided"}
                          </span>
                        </div>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h5 className="font-medium text-gray-900 mb-2">Partner 2</h5>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Name</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner2Name}
                          </span>
                        </div>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Email</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner2Email}
                          </span>
                        </div>
                        <div className="flex flex-col mb-2">
                          <span className="text-sm font-medium text-gray-500">Phone</span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner2Phone || "Not provided"}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-500">
                            Address
                          </span>
                          <span className="text-base text-gray-900">
                            {wedding.couple.partner2Address || "Not provided"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Wedding Preferences */}
                <div>
                  <h4 className="text-lg font-medium text-gray-900 mb-4">
                    Wedding Preferences
                  </h4>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Music
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.music || "None specified"}
                        </span>
                      </div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Flowers
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.flowers ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Bells
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.bells ? "Yes" : "No"}
                        </span>
                      </div>
                      <div className="flex flex-col mb-4">
                        <span className="text-sm font-medium text-gray-500">
                          Reception at Venue
                        </span>
                        <span className="text-base text-gray-900">
                          {wedding.receptionAtVenue ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details" className="p-6">
                <div className="bg-yellow-50 border border-yellow-100 rounded-md p-4 text-yellow-800">
                  Additional wedding details will be displayed here.
                </div>
              </TabsContent>

              <TabsContent value="notes" className="p-6">
                <div className="bg-yellow-50 border border-yellow-100 rounded-md p-4 text-yellow-800">
                  Wedding notes and comments will be displayed here.
                </div>
              </TabsContent>

              <TabsContent value="documents" className="p-6">
                <div className="space-y-6">
                  {/* Document Upload */}
                  <div className="bg-white rounded-lg border p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-medium text-gray-900">Add Documents</h4>
                      <div className="text-sm text-gray-500">Max size: 10MB</div>
                    </div>
                    <DocumentUpload 
                      weddingId={wedding.id} 
                      onSuccess={() => {
                        // Refresh document list on successful upload
                      }} 
                    />
                  </div>

                  {/* Document List */}
                  <div className="bg-white rounded-lg border p-6">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Uploaded Documents</h4>
                    <DocumentList weddingId={wedding.id} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="payments" className="p-6">
                <div className="bg-yellow-50 border border-yellow-100 rounded-md p-4 text-yellow-800">
                  Wedding payment information will be displayed here.
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column - Timeline */}
          <div className="w-1/3 bg-gray-50">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Wedding Timeline</h3>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(100vh-16rem)]">
              {wedding.timelineEvents && wedding.timelineEvents.length > 0 ? (
                <WeddingTimeline events={wedding.timelineEvents} />
              ) : (
                <div className="text-gray-500 text-center p-4">
                  No timeline events available
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="border-t border-gray-200 p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">
                Quick Actions
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start text-primary-600 bg-primary-50 hover:bg-primary-100"
                >
                  <Mail className="h-4 w-4 mr-1" />
                  Send Message
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start text-accent-600 bg-accent-50 hover:bg-accent-100"
                >
                  <Calendar className="h-4 w-4 mr-1" />
                  Add Calendar Event
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start text-secondary-600 bg-secondary-50 hover:bg-secondary-100"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Generate Document
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start text-gray-600 bg-gray-100 hover:bg-gray-200"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Update Status
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Message, Couple } from "@/lib/types";
import { format } from "date-fns";

interface RecentMessagesProps {
  messages: (Message & { couple?: Couple })[];
  onViewMessage: (messageId: number) => void;
}

export function RecentMessages({ messages, onViewMessage }: RecentMessagesProps) {
  // Function to get badge variant based on message status
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return <Badge variant="outline" className="bg-green-100 text-green-800">Sent</Badge>;
      case "read":
        return <Badge variant="outline" className="bg-green-100 text-green-800">Read</Badge>;
      case "draft":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Draft</Badge>;
      case "failed":
        return <Badge variant="outline" className="bg-red-100 text-red-800">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  // Function to get badge variant based on message type
  const getTypeBadge = (type: string) => {
    switch (type) {
      case "email":
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">Email</Badge>;
      case "sms":
        return <Badge variant="outline" className="bg-purple-100 text-purple-800">SMS</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Messages</CardTitle>
        <CardDescription>
          Recent communications with couples.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recipient</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {messages.length > 0 ? (
              messages.map((message) => (
                <TableRow key={message.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium">
                    {message.couple 
                      ? `${message.couple.partner1Name.split(' ')[0]} & ${message.couple.partner2Name.split(' ')[0]}` 
                      : `Couple #${message.coupleId}`}
                  </TableCell>
                  <TableCell>{message.subject}</TableCell>
                  <TableCell>
                    {getTypeBadge(message.type)}
                  </TableCell>
                  <TableCell className="text-gray-500">
                    {message.sentAt 
                      ? format(new Date(message.sentAt), "MMM d, yyyy") 
                      : format(new Date(message.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(message.status)}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      className="text-primary-600 hover:text-primary-900"
                      onClick={() => onViewMessage(message.id)}
                    >
                      View
                    </button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-4 text-gray-500">
                  No messages found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

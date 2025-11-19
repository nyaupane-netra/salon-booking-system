import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Card, CircularProgress, Alert } from "@mui/material";
import { Download, ArrowBack } from "@mui/icons-material";
import api from "../../../config/api";
import formatCurrency from "../../../util/formatCurrency";

const Receipt = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReceipt = async () => {
      try {
        const jwt = localStorage.getItem("jwt");
        const response = await api.get(`/api/payments/receipt/${bookingId}`, {
          headers: { Authorization: `Bearer ${jwt}` }
        });
        console.log("Receipt data received:", response.data);
        console.log("Receipt amount (raw):", response.data.amount);
        
        // If amount is less than 100, it might be stored in dollars instead of cents
        // Convert to dollars for display
        let displayAmount = response.data.amount;
        if (response.data.amount < 100) {
          console.warn("Receipt amount is less than 100, treating as dollars (this should not happen for new payments)");
          // For display, if it's in dollars, we don't divide
          displayAmount = response.data.amount * 100; // Convert to cents first, then divide by 100 below
        }
        
        console.log("Receipt amount (cents):", displayAmount, "amount in dollars:", displayAmount / 100);
        console.log("Receipt cardLast4:", response.data.cardLast4);
        setReceipt(response.data);
      } catch (err) {
        console.error("Error fetching receipt:", err);
        setError(err.response?.data?.error || "Failed to load receipt");
      } finally {
        setLoading(false);
      }
    };

    if (bookingId) {
      fetchReceipt();
    }
  }, [bookingId]);

  const handlePrint = () => {
    window.print();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "SUCCESS":
        return "text-green-600 bg-green-50";
      case "REFUNDED":
        return "text-orange-600 bg-orange-50";
      case "FAILED":
        return "text-red-600 bg-red-50";
      case "PENDING":
        return "text-blue-600 bg-blue-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };
  
  const getPaymentMethodDisplay = () => {
    if (!receipt) return "N/A";
    
    if (receipt.cardLast4) {
      const method = (receipt.paymentMethod || "card").toLowerCase();
      return `${method} ending in ${receipt.cardLast4}`;
    }
    
    return receipt.paymentMethod || "N/A";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-[90vh] flex justify-center items-center">
        <CircularProgress />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[90vh] flex justify-center items-center px-4">
        <Card className="w-full max-w-2xl p-8">
          <Alert severity="error">{error}</Alert>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate(-1)}
            sx={{ mt: 2 }}
          >
            Go Back
          </Button>
        </Card>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="min-h-[90vh] flex justify-center items-center px-4">
        <Card className="w-full max-w-2xl p-8">
          <Alert severity="info">Receipt not found</Alert>
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate(-1)}
            sx={{ mt: 2 }}
          >
            Go Back
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[90vh] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex justify-between items-center print:hidden">
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={() => navigate(-1)}
          >
            Back
          </Button>
          <Button
            variant="contained"
            startIcon={<Download />}
            onClick={handlePrint}
          >
            Print / Download
          </Button>
        </div>

        <Card className="p-8 shadow-lg">
          {/* Receipt Header */}
          <div className="border-b pb-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Payment Receipt</h1>
            <p className="text-gray-600">Receipt #{receipt.id}</p>
          </div>

          {/* Payment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-700 mb-3">Payment Information</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment ID:</span>
                  <span className="font-medium">{receipt.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Booking ID:</span>
                  <span className="font-medium">{receipt.bookingId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment Method:</span>
                  <span className="font-medium">{getPaymentMethodDisplay()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className={`px-2 py-1 rounded ${getStatusColor(receipt.status)}`}>
                    {receipt.status}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-700 mb-3">Amount Details</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount Paid:</span>
                  <span className="font-bold text-lg text-primary-color">
                    {(() => {
                      // If amount is less than 100, it's likely stored in dollars (old format)
                      // Otherwise, it's in cents and needs to be divided by 100
                      const displayAmount = receipt.amount < 100 ? receipt.amount : receipt.amount / 100;
                      return formatCurrency(displayAmount);
                    })()}
                  </span>
                </div>
                {receipt.stripePaymentIntentId && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction ID:</span>
                    <span className="font-mono text-xs">{receipt.stripePaymentIntentId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="border-t pt-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Additional Information</h2>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <span className="font-medium">Salon ID:</span> {receipt.salonId}
              </p>
              <p>
                <span className="font-medium">User ID:</span> {receipt.userId}
              </p>
              {receipt.paymentLinkId && (
                <p>
                  <span className="font-medium">Payment Link ID:</span> {receipt.paymentLinkId}
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="border-t pt-6 mt-6 text-center text-sm text-gray-500">
            <p>Thank you for your business!</p>
            <p className="mt-2">This is an automated receipt. Please keep this for your records.</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Receipt;


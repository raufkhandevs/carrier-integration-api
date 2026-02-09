// UPS API Types - Based on UPS Rating API documentation

// Request Types
export interface UPSRateRequest {
  RateRequest: {
    Request: {
      RequestOption?: string;
      SubVersion?: string;
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: UPSShipment;
  };
}

export interface UPSShipment {
  Shipper: UPSShipper;
  ShipTo: UPSShipTo;
  ShipFrom?: UPSShipFrom;
  Service?: UPSService;
  Package: UPSPackage[];
  ShipmentRatingOptions?: {
    NegotiatedRatesIndicator?: string;
    RateChartIndicator?: string;
  };
  DeliveryTimeInformation?: {
    PackageBillType?: string;
    Pickup?: {
      Date: string;
      Time?: string;
    };
  };
}

export interface UPSShipper {
  Name?: string;
  ShipperNumber?: string;
  Address: UPSAddress;
}

export interface UPSShipTo {
  Name?: string;
  Address: UPSAddress;
}

export interface UPSShipFrom {
  Name?: string;
  Address: UPSAddress;
}

export interface UPSAddress {
  AddressLine?: string[];
  City: string;
  StateProvinceCode?: string;
  PostalCode: string;
  CountryCode: string;
  ResidentialAddressIndicator?: string;
}

export interface UPSService {
  Code: string;
  Description?: string;
}

export interface UPSPackage {
  PackagingType: {
    Code: string;
    Description?: string;
  };
  Dimensions?: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
  PackageWeight: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Weight: string;
  };
  PackageServiceOptions?: {
    DeclaredValue?: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
  };
}

// Response Types
export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: UPSAlert[];
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    RatedShipment: UPSRatedShipment[];
  };
}

export interface UPSAlert {
  Code: string;
  Description: string;
}

export interface UPSRatedShipment {
  Service: {
    Code: string;
    Description?: string;
  };
  RatedShipmentAlert?: UPSAlert[];
  BillingWeight: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Weight: string;
  };
  TransportationCharges: UPSCharge;
  ServiceOptionsCharges?: UPSCharge;
  TotalCharges: UPSCharge;
  NegotiatedRateCharges?: {
    TotalCharge: UPSCharge;
  };
  GuaranteedDelivery?: {
    BusinessDaysInTransit?: string;
    DeliveryByTime?: string;
  };
  TimeInTransit?: {
    ServiceSummary?: {
      EstimatedArrival?: {
        Arrival?: {
          Date: string;
          Time?: string;
        };
        BusinessDaysInTransit?: string;
      };
    };
  };
  RatedPackage?: UPSRatedPackage[];
}

export interface UPSCharge {
  CurrencyCode: string;
  MonetaryValue: string;
}

export interface UPSRatedPackage {
  TransportationCharges: UPSCharge;
  ServiceOptionsCharges?: UPSCharge;
  TotalCharges: UPSCharge;
  Weight?: string;
  BillingWeight?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
}

// Error Response
export interface UPSErrorResponse {
  response?: {
    errors?: UPSError[];
  };
}

export interface UPSError {
  code: string;
  message: string;
}

// Service code to name mapping
export const UPS_SERVICE_CODES: Record<string, string> = {
  '01': 'UPS Next Day Air',
  '02': 'UPS 2nd Day Air',
  '03': 'UPS Ground',
  '07': 'UPS Worldwide Express',
  '08': 'UPS Worldwide Expedited',
  '11': 'UPS Standard',
  '12': 'UPS 3 Day Select',
  '13': 'UPS Next Day Air Saver',
  '14': 'UPS Next Day Air Early',
  '54': 'UPS Worldwide Express Plus',
  '59': 'UPS 2nd Day Air A.M.',
  '65': 'UPS Saver',
  '82': 'UPS Today Standard',
  '83': 'UPS Today Dedicated Courier',
  '84': 'UPS Today Intercity',
  '85': 'UPS Today Express',
  '86': 'UPS Today Express Saver',
  '96': 'UPS Worldwide Express Freight',
};

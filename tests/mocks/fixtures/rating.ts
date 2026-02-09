export const ratingSuccessResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success',
      },
      TransactionReference: {
        CustomerContext: 'rate-test',
      },
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '12.50',
        },
        ServiceOptionsCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '0.00',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '12.50',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '5',
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '12.50',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '12.50',
            },
            Weight: '5.0',
          },
        ],
      },
    ],
  },
};

export const ratingMultipleServicesResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success',
      },
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
          },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '12.50',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '12.50',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '5',
        },
      },
      {
        Service: {
          Code: '02',
          Description: 'UPS 2nd Day Air',
        },
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
          },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '28.75',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '28.75',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '2',
        },
      },
      {
        Service: {
          Code: '01',
          Description: 'UPS Next Day Air',
        },
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
          },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.99',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.99',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1',
        },
      },
    ],
  },
};

export const ratingNegotiatedResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success',
      },
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
          },
          Weight: '5.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.00',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.00',
        },
        NegotiatedRateCharges: {
          TotalCharge: {
            CurrencyCode: 'USD',
            MonetaryValue: '10.50',
          },
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '5',
        },
      },
    ],
  },
};

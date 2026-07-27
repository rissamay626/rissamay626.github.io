package com.furryland.ziplookup;

import java.util.*;

/**
 * Furry Land Zip Lookup Service
 * Data model and lookup controller for mobile pet grooming service areas.
 */
public class App {

    public static class ServiceArea {
        private String location;
        private String zipCode;
        private String phone;
        private String bookingUrl;
        private String city;
        private String state;
        private Double lat;
        private Double lng;
        private String notes;

        public ServiceArea(String location, String zipCode, String phone, String bookingUrl, String city, String state, Double lat, Double lng, String notes) {
            this.location = location;
            this.zipCode = zipCode;
            this.phone = phone;
            this.bookingUrl = bookingUrl;
            this.city = city;
            this.state = state;
            this.lat = lat;
            this.lng = lng;
            this.notes = notes;
        }

        public String getLocation() { return location; }
        public String getZipCode() { return zipCode; }
        public String getPhone() { return phone; }
        public String getBookingUrl() { return bookingUrl; }
        public String getCity() { return city; }
        public String getState() { return state; }
        public Double getLat() { return lat; }
        public Double getLng() { return lng; }
        public String getNotes() { return notes; }
    }

    private final List<ServiceArea> serviceAreas = new ArrayList<>();

    public void addServiceArea(ServiceArea area) {
        serviceAreas.add(area);
    }

    public Optional<ServiceArea> findByZipCode(String zipCode) {
        if (zipCode == null) return Optional.empty();
        String cleanZip = zipCode.replaceAll("[^0-9]", "");
        return serviceAreas.stream()
                .filter(a -> a.getZipCode().equals(cleanZip))
                .findFirst();
    }

    public List<ServiceArea> searchByLocation(String query) {
        if (query == null || query.trim().isEmpty()) return Collections.emptyList();
        String lowerQuery = query.toLowerCase().trim();
        List<ServiceArea> results = new ArrayList<>();
        for (ServiceArea area : serviceAreas) {
            if ((area.getLocation() != null && area.getLocation().toLowerCase().contains(lowerQuery)) ||
                (area.getCity() != null && area.getCity().toLowerCase().contains(lowerQuery)) ||
                (area.getState() != null && area.getState().toLowerCase().contains(lowerQuery))) {
                results.add(area);
            }
        }
        return results;
    }

    public static void main(String[] args) {
        App app = new App();
        app.addServiceArea(new ServiceArea("Baton Rouge, LA", "70808", "(225) 555-0199", "https://moego.pet/furryland-br", "Baton Rouge", "LA", 30.4515, -91.1871, "Active Route"));
        System.out.println("Furry Land Zip Lookup Service initialized in Java.");
        Optional<ServiceArea> area = app.findByZipCode("70808");
        area.ifPresent(a -> System.out.println("Found ZIP: " + a.getZipCode() + " - " + a.getLocation()));
    }
}

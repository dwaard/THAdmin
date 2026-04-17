/**
 * GenericModel interface represents a generic data model used across the
 * application. It includes common properties that are expected in most data 
 * models, such as 'id' and 'campaign_id'.
 * 
 * Extension properties (like 'isUpdating') are included to facilitate state
 * management on the frontend, even though they are not part of the backend 
 * data model.
 * 
 * The interface is defined so extending models can be used with the 
 * `GenericCrudService` for CRUD operations.
 */
export interface GenericModel {
    /**
     * The unique identifier of the item. It corresponds to the Laravel default 
     * 'id' field in the backend.
     */
    id: number;

    /**
     * The campaign ID to which this item belongs. Most items are expected to be 
     * associated with a campaign
     */
    campaign_id?: number;

    // Other Laravel default fields that are commonly used in models, but not 
    // mandatory for all models
    created_at?: string;
    updated_at?: string;

    /**
     * Extension property to indicate if the item is currently being updated.
     * An extension property means that it is not part of the backend data 
     * model. It is used only on the frontend for state management.
     */
    isUpdating?: boolean;
}
